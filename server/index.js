// ── Busify API server ──
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { db, uid, token, tx, notify, refCode } from './db.js';
import { seed, ensureTimetables, ensureLiveBuses } from './seed.js';
import { startSim, tripLive, effDepart } from './sim.js';
import { collect, refreshStatus, finalizePayment, failPayment, refund, paymentsMode, validCmPhone, normalizePhone } from './campay.js';
import { CITIES } from '../shared/cities.js';
import { roadKm, routePoint, haversineKm } from '../shared/geo.js';
import { BUS_TYPES } from './data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIN = 60_000;
const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ── boot ──
seed();
ensureTimetables();
ensureLiveBuses();
startSim();
// keep a rolling week of timetables + keep the demo map alive
setInterval(() => { try { ensureTimetables(); ensureLiveBuses(); } catch (e) { console.error(e); } }, 10 * 60_000);

// ── helpers ──
const asyncH = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => {
  console.error('[api]', e);
  res.status(e.status || 500).json({ error: e.message || 'Server error' });
});
const fail = (msg, status = 400) => { const e = new Error(msg); e.status = status; throw e; };

function auth(required = true) {
  return (req, res, next) => {
    const h = req.headers.authorization || '';
    const t = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (t) {
      const s = db.prepare('SELECT * FROM sessions WHERE token = ? AND expires_at > ?').get(t, Date.now());
      if (s) req.user = db.prepare('SELECT * FROM users WHERE id = ?').get(s.user_id);
    }
    if (required && !req.user) return res.status(401).json({ error: 'Please sign in.' });
    next();
  };
}

const userPublic = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, verified: !!u.verified, created_at: u.created_at });

function agencyPublic(a) {
  if (!a) return null;
  return { ...a, amenities: JSON.parse(a.amenities || '[]'), refund_policy: JSON.parse(a.refund_policy || '[]'), verified: !!a.verified };
}

function seatsLeft(tripId) {
  const avail = db.prepare("SELECT COUNT(*) c FROM seats WHERE trip_id = ? AND status = 'available'").get(tripId).c;
  const held = db.prepare('SELECT seats FROM holds WHERE trip_id = ? AND expires_at > ?').all(tripId, Date.now());
  const heldCount = held.reduce((n, h) => n + JSON.parse(h.seats).length, 0);
  return Math.max(0, avail - heldCount);
}

function tripCard(t) {
  const a = db.prepare('SELECT * FROM agencies WHERE id = ?').get(t.agency_id);
  const live = tripLive(t);
  return {
    id: t.id, agency: agencyPublic(a), from_city: t.from_city, to_city: t.to_city,
    depart_at: t.depart_at, arrive_at: t.arrive_at, eff_depart_at: effDepart(t),
    eff_arrive_at: effDepart(t) + (t.arrive_at - t.depart_at),
    delay_min: t.delay_min, status: t.status, price: t.price, bus_type: t.bus_type,
    bus_type_label: BUS_TYPES[t.bus_type].label, bus_no: t.bus_no, seats_total: t.seats_total,
    seats_left: seatsLeft(t.id), platform: t.platform, distance_km: t.distance_km,
    duration_min: t.duration_min, progress: live.progress, speed: live.speed, eta_min: live.etaMin,
    cancel_reason: t.cancel_reason, curve: t.curve,
  };
}

function tripPosition(t) {
  const live = tripLive(t);
  return routePoint(t.from_city, t.to_city, live.progress, t.curve);
}

function stationFor(agencyId, city) {
  return db.prepare('SELECT * FROM stations WHERE agency_id = ? AND city = ?').get(agencyId, city) || null;
}

function bookingDetail(b) {
  const t = db.prepare('SELECT * FROM trips WHERE id = ?').get(b.trip_id);
  const card = tripCard(t);
  const a = db.prepare('SELECT * FROM agencies WHERE id = ?').get(t.agency_id);
  const payment = b.payment_ref ? db.prepare('SELECT * FROM payments WHERE reference = ?').get(b.payment_ref) : null;
  return {
    id: b.id, reference: b.reference, status: b.status,
    seats: JSON.parse(b.seats), passengers: JSON.parse(b.passengers),
    contact: JSON.parse(b.contact), luggage: JSON.parse(b.luggage || '[]'),
    amount: b.amount, fee: b.fee, total: b.total,
    service_fee: 100 * JSON.parse(b.seats).length,
    luggage_fee: b.fee - 100 * JSON.parse(b.seats).length,
    payment_method: b.payment_method, payment_ref: b.payment_ref,
    payment: payment ? { reference: payment.reference, status: payment.status, mode: payment.mode, operator: payment.operator, phone: payment.phone, ussd_code: payment.ussd_code } : null,
    refund_amount: b.refund_amount, refund_status: b.refund_status, refund_ref: b.refund_ref,
    created_at: b.created_at, cancelled_at: b.cancelled_at,
    trip: card, position: tripPosition(t),
    from_station: stationFor(t.agency_id, t.from_city), to_station: stationFor(t.agency_id, t.to_city),
    agency: agencyPublic(a),
  };
}

function refundQuote(b, t) {
  const a = db.prepare('SELECT * FROM agencies WHERE id = ?').get(t.agency_id);
  const tiers = JSON.parse(a.refund_policy || '[]').sort((x, y) => y.hours - x.hours);
  if (t.status === 'cancelled') return { percent: 100, amount: b.total, reason: 'Agency cancelled this trip — full refund.' };
  const hoursBefore = (effDepart(t) - Date.now()) / 3_600_000;
  if (hoursBefore <= 0 || t.status === 'in_transit' || t.status === 'arrived')
    return { percent: 0, amount: 0, reason: 'The bus has already departed — no refund.' };
  const tier = tiers.find((x) => hoursBefore >= x.hours) || tiers[tiers.length - 1] || { percent: 0 };
  return { percent: tier.percent, amount: Math.round((b.total * tier.percent) / 100), reason: `Cancelled ${hoursBefore >= 24 ? Math.floor(hoursBefore / 24) + ' day(s)' : Math.max(1, Math.round(hoursBefore)) + ' h'} before departure → ${tier.percent}% refund per ${a.name} policy.` };
}

function createSession(userId) {
  const t = token();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(t, userId, Date.now() + 30 * 86400_000);
  return t;
}
const otp6 = () => String(Math.floor(100000 + Math.random() * 900000));

// ── meta / health ──
app.get('/api/health', (req, res) => res.json({ ok: true, app: 'Busify', payments: paymentsMode() }));
app.get('/api/meta', (req, res) => res.json({
  cities: CITIES, payments_mode: paymentsMode(),
  demo_account: { email: 'demo@busify.cm', password: 'demo1234' },
  bus_types: BUS_TYPES,
}));

// ── auth ──
app.post('/api/auth/register', asyncH(async (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (!name || !email || !password) fail('Name, email and password are required.');
  if (String(password).length < 6) fail('Password must be at least 6 characters.');
  if (!/^\S+@\S+\.\S+$/.test(email)) fail('Enter a valid email address.');
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(String(email).toLowerCase())) fail('An account with this email already exists.');
  const id = uid();
  const code = otp6();
  db.prepare('INSERT INTO users (id, name, email, phone, password_hash, verified, otp, created_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)')
    .run(id, name.trim(), String(email).toLowerCase(), phone || null, bcrypt.hashSync(String(password), 10), code, Date.now());
  notify(id, 'welcome', 'Welcome to Busify 👋', 'Book seats across Cameroon, pay with MoMo and track your bus live.');
  res.json({ token: createSession(id), user: userPublic(db.prepare('SELECT * FROM users WHERE id = ?').get(id)), demo_otp: code });
}));

app.post('/api/auth/verify', auth(), asyncH(async (req, res) => {
  const { otp } = req.body || {};
  if (!req.user.otp || String(otp) !== req.user.otp) fail('Invalid verification code.');
  db.prepare('UPDATE users SET verified = 1, otp = NULL WHERE id = ?').run(req.user.id);
  res.json({ user: userPublic(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
}));

app.post('/api/auth/resend-otp', auth(), asyncH(async (req, res) => {
  const code = otp6();
  db.prepare('UPDATE users SET otp = ? WHERE id = ?').run(code, req.user.id);
  res.json({ demo_otp: code });
}));

app.post('/api/auth/login', asyncH(async (req, res) => {
  const { email, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').toLowerCase());
  if (!u || !bcrypt.compareSync(String(password || ''), u.password_hash)) fail('Wrong email or password.', 401);
  res.json({ token: createSession(u.id), user: userPublic(u), demo_otp: u.verified ? undefined : u.otp });
}));

app.post('/api/auth/forgot', asyncH(async (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(req.body?.email || '').toLowerCase());
  if (!u) return res.json({ ok: true }); // don't leak account existence
  const code = otp6();
  db.prepare('UPDATE users SET reset_code = ? WHERE id = ?').run(code, u.id);
  res.json({ ok: true, demo_code: code });
}));

app.post('/api/auth/reset', asyncH(async (req, res) => {
  const { email, code, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').toLowerCase());
  if (!u || !u.reset_code || u.reset_code !== String(code)) fail('Invalid reset code.');
  if (String(password || '').length < 6) fail('Password must be at least 6 characters.');
  db.prepare('UPDATE users SET password_hash = ?, reset_code = NULL, verified = 1 WHERE id = ?')
    .run(bcrypt.hashSync(String(password), 10), u.id);
  res.json({ ok: true });
}));

app.get('/api/me', auth(), (req, res) => res.json({ user: userPublic(req.user) }));
app.patch('/api/me', auth(), asyncH(async (req, res) => {
  const { name, phone } = req.body || {};
  db.prepare('UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?')
    .run(name || null, phone || null, req.user.id);
  res.json({ user: userPublic(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
}));
app.post('/api/auth/logout', auth(), (req, res) => {
  const t = (req.headers.authorization || '').slice(7);
  db.prepare('DELETE FROM sessions WHERE token = ?').run(t);
  res.json({ ok: true });
});

// ── agencies ──
app.get('/api/agencies', asyncH(async (req, res) => {
  const { city, q } = req.query;
  let rows = db.prepare('SELECT * FROM agencies ORDER BY rating DESC').all().map(agencyPublic);
  const stations = db.prepare('SELECT * FROM stations').all();
  rows = rows.map((a) => {
    const mine = stations.filter((s) => s.agency_id === a.id);
    const cities = [...new Set(mine.map((s) => s.city))];
    const routes = db.prepare('SELECT from_city, to_city FROM routes WHERE agency_id = ?').all(a.id);
    const minPrice = Math.min(...routes.map((r) => Math.round((1000 + roadKm(r.from_city, r.to_city) * 11) / 25) * 25));
    return { ...a, cities, routes_count: routes.length, from_price: isFinite(minPrice) ? minPrice : null };
  });
  if (city) rows = rows.filter((a) => a.cities.includes(city));
  if (q) {
    const s = String(q).toLowerCase();
    rows = rows.filter((a) => a.name.toLowerCase().includes(s) || a.cities.some((c) => c.toLowerCase().includes(s)));
  }
  res.json({ agencies: rows });
}));

app.get('/api/agencies/:slug', asyncH(async (req, res) => {
  const a = db.prepare('SELECT * FROM agencies WHERE slug = ? OR id = ?').get(req.params.slug, req.params.slug);
  if (!a) fail('Agency not found.', 404);
  const stations = db.prepare('SELECT * FROM stations WHERE agency_id = ?').all(a.id);
  const routes = db.prepare('SELECT * FROM routes WHERE agency_id = ?').all(a.id).map((r) => ({
    from: r.from_city, to: r.to_city, times: JSON.parse(r.times),
    km: roadKm(r.from_city, r.to_city),
    from_price: Math.round((1000 + roadKm(r.from_city, r.to_city) * 11) / 25) * 25,
  }));
  const nextTrips = db.prepare("SELECT * FROM trips WHERE agency_id = ? AND depart_at > ? AND status != 'cancelled' ORDER BY depart_at LIMIT 8").all(a.id, Date.now());
  res.json({ agency: agencyPublic(a), stations, routes, next_trips: nextTrips.map(tripCard) });
}));

app.post('/api/agencies/:id/messages', auth(), asyncH(async (req, res) => {
  const a = db.prepare('SELECT * FROM agencies WHERE id = ?').get(req.params.id);
  if (!a) fail('Agency not found.', 404);
  const body = String(req.body?.body || '').trim();
  if (!body) fail('Message is empty.');
  const reply = `Thank you for contacting ${a.name}! Our team has received your message and will reply shortly on ${req.user.phone || 'your account phone'}. For urgent help call ${a.phone}.`;
  db.prepare('INSERT INTO messages (id, agency_id, user_id, body, reply, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(uid(), a.id, req.user.id, body, reply, Date.now());
  res.json({ ok: true, reply });
}));

app.post('/api/agency-applications', asyncH(async (req, res) => {
  const { name, city, phone, email, note } = req.body || {};
  if (!name || !phone) fail('Agency name and phone are required.');
  db.prepare('INSERT INTO agency_applications (id, name, city, phone, email, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(uid(), name, city || null, phone, email || null, note || null, Date.now());
  res.json({ ok: true });
}));

// ── search & trips ──
app.get('/api/trips', asyncH(async (req, res) => {
  const { from, to, date, agency, type, sort, max_price } = req.query;
  if (!from || !to) fail('Pick a departure and destination city.');
  if (from === to) fail('Departure and destination must differ.');
  let start = Date.now() - 5 * MIN, end = Date.now() + 8 * 86400_000;
  if (date) {
    const d = new Date(String(date) + 'T00:00:00');
    if (isNaN(d.getTime())) fail('Invalid date.');
    start = Math.max(d.getTime(), Date.now() - 5 * MIN);
    end = d.getTime() + 86400_000;
  }
  let rows = db.prepare("SELECT * FROM trips WHERE from_city = ? AND to_city = ? AND depart_at >= ? AND depart_at < ? AND status IN ('scheduled','boarding') AND depart_at + delay_min * 60000 > ? ORDER BY depart_at")
    .all(from, to, start, end, Date.now() - 2 * MIN);
  if (agency) rows = rows.filter((t) => t.agency_id === agency);
  if (type) rows = rows.filter((t) => t.bus_type === type);
  if (max_price) rows = rows.filter((t) => t.price <= Number(max_price));
  let cards = rows.map(tripCard);
  if (sort === 'price_asc') cards.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') cards.sort((a, b) => b.price - a.price);
  else if (sort === 'duration') cards.sort((a, b) => a.duration_min - b.duration_min);
  else if (sort === 'rating') cards.sort((a, b) => b.agency.rating - a.agency.rating);
  else cards.sort((a, b) => a.eff_depart_at - b.eff_depart_at);
  res.json({ trips: cards, count: cards.length });
}));

app.get('/api/departures', asyncH(async (req, res) => {
  const city = req.query.city || 'Douala';
  const limit = Math.min(12, Number(req.query.limit) || 6);
  const rows = db.prepare("SELECT * FROM trips WHERE from_city = ? AND depart_at + delay_min * 60000 > ? AND status IN ('scheduled','boarding') ORDER BY depart_at LIMIT ?")
    .all(city, Date.now(), limit);
  res.json({ trips: rows.map(tripCard) });
}));

app.get('/api/routes/popular', asyncH(async (req, res) => {
  const pairs = [['Douala', 'Yaounde'], ['Douala', 'Bafoussam'], ['Douala', 'Buea'], ['Yaounde', 'Bamenda'], ['Douala', 'Limbe'], ['Douala', 'Kribi'], ['Yaounde', 'Garoua'], ['Buea', 'Douala']];
  const out = pairs.map(([from, to]) => {
    const km = roadKm(from, to);
    const next = db.prepare("SELECT * FROM trips WHERE from_city = ? AND to_city = ? AND depart_at > ? AND status != 'cancelled' ORDER BY depart_at LIMIT 1").get(from, to, Date.now());
    const agencies = db.prepare('SELECT COUNT(DISTINCT agency_id) c FROM routes WHERE from_city = ? AND to_city = ?').get(from, to).c;
    return { from, to, km, from_price: Math.round((1000 + km * 11) / 25) * 25, agencies, next_depart_at: next?.depart_at || null };
  });
  res.json({ routes: out });
}));

app.get('/api/trips/:id', auth(false), asyncH(async (req, res) => {
  const t = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  if (!t) fail('Trip not found.', 404);
  const now = Date.now();
  const holds = db.prepare('SELECT * FROM holds WHERE trip_id = ? AND expires_at > ?').all(t.id, now);
  const holdMap = {};
  for (const h of holds) for (const s of JSON.parse(h.seats)) holdMap[s] = h.user_id;
  const seats = db.prepare('SELECT * FROM seats WHERE trip_id = ? ORDER BY seat_no').all(t.id).map((s) => ({
    no: s.seat_no,
    status: s.status === 'booked' ? 'booked' : holdMap[s.seat_no] ? (req.user && holdMap[s.seat_no] === req.user.id ? 'mine' : 'held') : 'available',
  }));
  const myHold = req.user ? holds.find((h) => h.user_id === req.user.id) : null;
  res.json({
    trip: tripCard(t), seats, layout: BUS_TYPES[t.bus_type],
    my_hold: myHold ? { id: myHold.id, seats: JSON.parse(myHold.seats), expires_at: myHold.expires_at } : null,
    from_station: stationFor(t.agency_id, t.from_city), to_station: stationFor(t.agency_id, t.to_city),
  });
}));

// Hold seats for checkout — the anti-double-booking lock.
app.post('/api/trips/:id/hold', auth(), asyncH(async (req, res) => {
  const t = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  if (!t) fail('Trip not found.', 404);
  if (!['scheduled', 'boarding'].includes(t.status) || effDepart(t) < Date.now()) fail('This trip is no longer open for booking.');
  const seats = [...new Set((req.body?.seats || []).map(Number))].filter((n) => n >= 1 && n <= t.seats_total);
  if (!seats.length) fail('Select at least one seat.');
  if (seats.length > 5) fail('Maximum 5 seats per booking.');
  const holdId = uid();
  const expires = Date.now() + 10 * MIN;
  tx(() => {
    db.prepare('DELETE FROM holds WHERE trip_id = ? AND user_id = ?').run(t.id, req.user.id);
    const otherHolds = db.prepare('SELECT * FROM holds WHERE trip_id = ? AND expires_at > ?').all(t.id, Date.now());
    const taken = new Set();
    for (const h of otherHolds) for (const s of JSON.parse(h.seats)) taken.add(s);
    for (const s of seats) {
      const seat = db.prepare('SELECT * FROM seats WHERE trip_id = ? AND seat_no = ?').get(t.id, s);
      if (!seat || seat.status !== 'available' || taken.has(s)) fail(`Seat ${s} was just taken — pick another.`);
    }
    db.prepare('INSERT INTO holds (id, trip_id, user_id, seats, expires_at) VALUES (?, ?, ?, ?, ?)')
      .run(holdId, t.id, req.user.id, JSON.stringify(seats), expires);
  });
  res.json({ hold_id: holdId, seats, expires_at: expires });
}));

app.delete('/api/trips/:id/hold', auth(), asyncH(async (req, res) => {
  db.prepare('DELETE FROM holds WHERE trip_id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
}));

app.get('/api/trips/:id/live', asyncH(async (req, res) => {
  const t = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  if (!t) fail('Trip not found.', 404);
  const live = tripLive(t);
  res.json({ status: t.status, delay_min: t.delay_min, eff_depart_at: effDepart(t), ...live, position: tripPosition(t), bus_no: t.bus_no, from_city: t.from_city, to_city: t.to_city, platform: t.platform });
}));

app.get('/api/live/buses', asyncH(async (req, res) => {
  const rows = db.prepare("SELECT * FROM trips WHERE status IN ('in_transit','boarding')").all();
  res.json({
    buses: rows.map((t) => {
      const a = db.prepare('SELECT name, short, color FROM agencies WHERE id = ?').get(t.agency_id);
      const live = tripLive(t);
      return { trip_id: t.id, bus_no: t.bus_no, from: t.from_city, to: t.to_city, status: t.status, color: a.color, agency: a.name, short: a.short, progress: live.progress, speed: live.speed, eta_min: live.etaMin, position: tripPosition(t), curve: t.curve };
    }),
  });
}));

// ── bookings ──
app.post('/api/bookings', auth(), asyncH(async (req, res) => {
  const { trip_id, hold_id, passengers, contact, luggage } = req.body || {};
  const t = db.prepare('SELECT * FROM trips WHERE id = ?').get(trip_id);
  if (!t) fail('Trip not found.', 404);
  const hold = db.prepare('SELECT * FROM holds WHERE id = ? AND user_id = ? AND expires_at > ?').get(hold_id, req.user.id, Date.now());
  if (!hold || hold.trip_id !== t.id) fail('Your seat hold expired — please select seats again.');
  const seats = JSON.parse(hold.seats);
  if (!Array.isArray(passengers) || passengers.length !== seats.length) fail('One passenger per seat is required.');
  for (const p of passengers) if (!String(p.name || '').trim()) fail('Every passenger needs a full name.');
  if (!contact?.phone || !validCmPhone(contact.phone)) fail('Enter a valid Cameroon phone number (6XX XXX XXX).');
  const bags = Array.isArray(luggage) ? luggage.slice(0, 4) : [];
  for (const b of bags) {
    if (!String(b.description || '').trim()) fail('Describe each luggage item.');
    if (!(Number(b.weight) > 0 && Number(b.weight) <= 40)) fail('Luggage weight must be 1–40 kg.');
  }
  if (!['scheduled', 'boarding'].includes(t.status) || effDepart(t) < Date.now()) fail('This trip has closed for booking.');

  const amount = t.price * seats.length;
  const serviceFee = 100 * seats.length;
  const luggageFee = Math.max(0, bags.length - 2) * 500;
  const fee = serviceFee + luggageFee;
  const id = uid();
  const reference = refCode('BSF');
  const tagged = bags.map((b) => ({ tag: refCode('LUG'), description: b.description.trim(), weight: Number(b.weight), status: 'checked_in' }));
  const sortedPassengers = seats.map((s, i) => ({ seat: s, name: passengers[i].name.trim(), id_number: passengers[i].id_number || null }));
  db.prepare(`INSERT INTO bookings (id, reference, user_id, trip_id, seats, passengers, contact, luggage, amount, fee, total, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment', ?)`)
    .run(id, reference, req.user.id, t.id, JSON.stringify(seats), JSON.stringify(sortedPassengers),
      JSON.stringify({ name: contact.name || req.user.name, phone: normalizePhone(contact.phone), email: contact.email || req.user.email }),
      JSON.stringify(tagged), amount, fee, amount + fee, Date.now());
  res.json({ booking: bookingDetail(db.prepare('SELECT * FROM bookings WHERE id = ?').get(id)) });
}));

app.get('/api/bookings', auth(), asyncH(async (req, res) => {
  const rows = db.prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ bookings: rows.map(bookingDetail) });
}));

app.get('/api/bookings/:id', auth(), asyncH(async (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!b) fail('Booking not found.', 404);
  res.json({ booking: bookingDetail(b) });
}));

app.post('/api/bookings/:id/pay', auth(), asyncH(async (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!b) fail('Booking not found.', 404);
  if (b.status !== 'pending_payment') fail('This booking is not awaiting payment.');
  const t = db.prepare('SELECT * FROM trips WHERE id = ?').get(b.trip_id);
  if (effDepart(t) < Date.now() - 5 * MIN) fail('This trip has already departed.');
  const { operator, phone } = req.body || {};
  if (!['mtn', 'orange'].includes(operator)) fail('Choose MTN MoMo or Orange Money.');
  if (!validCmPhone(phone)) fail('Enter a valid Cameroon mobile money number.');
  const payment = await collect({ booking: b, operator, phone });
  res.json({
    payment: { reference: payment.reference, status: payment.status, mode: payment.mode, operator: payment.operator, phone: payment.phone, ussd_code: payment.ussd_code, amount: payment.amount },
    instructions: payment.mode === 'demo'
      ? 'Demo mode: a USSD push is simulated. Approve it with the button below or wait ~15 s.'
      : `A payment prompt was sent to ${payment.phone}. Approve it on your phone${payment.ussd_code ? ` (or dial ${payment.ussd_code})` : ''}.`,
  });
}));

app.get('/api/bookings/:id/payment', auth(), asyncH(async (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!b || !b.payment_ref) fail('No payment for this booking.', 404);
  const p = await refreshStatus(b.payment_ref);
  res.json({ payment: { reference: p.reference, status: p.status, mode: p.mode }, booking_status: db.prepare('SELECT status FROM bookings WHERE id = ?').get(b.id).status });
}));

app.post('/api/payments/:ref/demo-approve', auth(), asyncH(async (req, res) => {
  if (paymentsMode() !== 'demo') fail('Demo actions are disabled in live mode.', 403);
  const p = db.prepare('SELECT p.* FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE p.reference = ? AND b.user_id = ?').get(req.params.ref, req.user.id);
  if (!p) fail('Payment not found.', 404);
  finalizePayment(p.reference);
  res.json({ ok: true });
}));

app.post('/api/payments/:ref/demo-decline', auth(), asyncH(async (req, res) => {
  if (paymentsMode() !== 'demo') fail('Demo actions are disabled in live mode.', 403);
  const p = db.prepare('SELECT p.* FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE p.reference = ? AND b.user_id = ?').get(req.params.ref, req.user.id);
  if (!p) fail('Payment not found.', 404);
  failPayment(p.reference, 'You declined the USSD prompt (demo).');
  res.json({ ok: true });
}));

app.get('/api/bookings/:id/refund-quote', auth(), asyncH(async (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!b) fail('Booking not found.', 404);
  const t = db.prepare('SELECT * FROM trips WHERE id = ?').get(b.trip_id);
  res.json({ quote: refundQuote(b, t), policy: agencyPublic(db.prepare('SELECT * FROM agencies WHERE id = ?').get(t.agency_id)).refund_policy });
}));

app.post('/api/bookings/:id/cancel', auth(), asyncH(async (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!b) fail('Booking not found.', 404);
  if (!['paid', 'pending_payment'].includes(b.status)) fail('This booking cannot be cancelled.');
  const t = db.prepare('SELECT * FROM trips WHERE id = ?').get(b.trip_id);
  const quote = b.status === 'paid' ? refundQuote(b, t) : { percent: 0, amount: 0, reason: 'Unpaid booking released.' };
  tx(() => {
    db.prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?").run(Date.now(), b.id);
    db.prepare('DELETE FROM booking_seats WHERE booking_id = ?').run(b.id);
    db.prepare("UPDATE seats SET status = 'available' WHERE trip_id = ? AND seat_no IN (" + JSON.parse(b.seats).map(() => '?').join(',') + ")")
      .run(b.trip_id, ...JSON.parse(b.seats));
    db.prepare('DELETE FROM holds WHERE trip_id = ? AND user_id = ?').run(b.trip_id, b.user_id);
  });
  if (b.status === 'paid' && quote.amount > 0) {
    await refund(b, quote.amount);
    notify(b.user_id, 'refund', 'Refund on its way 💸', `${quote.reason} ${quote.amount.toLocaleString()} FCFA will be returned to your mobile money account.`, b.trip_id, b.id);
  } else {
    notify(b.user_id, 'booking', 'Booking cancelled', `Booking ${b.reference} was cancelled. ${quote.reason}`, b.trip_id, b.id);
  }
  res.json({ booking: bookingDetail(db.prepare('SELECT * FROM bookings WHERE id = ?').get(b.id)), quote });
}));

// ── notifications ──
app.get('/api/notifications', auth(), asyncH(async (req, res) => {
  const rows = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 60').all(req.user.id);
  res.json({ notifications: rows.map((n) => ({ ...n, read: !!n.read })), unread: rows.filter((n) => !n.read).length });
}));
app.post('/api/notifications/read', auth(), asyncH(async (req, res) => {
  const ids = req.body?.ids;
  if (Array.isArray(ids) && ids.length) {
    const mark = db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ? AND id = ?');
    for (const id of ids) mark.run(req.user.id, id);
  } else {
    db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user.id);
  }
  res.json({ ok: true });
}));

// ── nearby stations ──
app.get('/api/stations/nearby', asyncH(async (req, res) => {
  const lat = Number(req.query.lat), lng = Number(req.query.lng);
  if (!isFinite(lat) || !isFinite(lng)) fail('lat and lng are required.');
  const limit = Math.min(30, Number(req.query.limit) || 12);
  const rows = db.prepare('SELECT s.*, a.name agency_name, a.slug agency_slug, a.short, a.color, a.phone FROM stations s JOIN agencies a ON a.id = s.agency_id').all();
  const out = rows.map((s) => ({ ...s, distance_km: Math.round(haversineKm({ lat, lng }, { lat: s.lat, lng: s.lng }) * 10) / 10 }))
    .sort((a, b) => a.distance_km - b.distance_km).slice(0, limit);
  res.json({ stations: out });
}));

// ── production static serving (npm start) ──
const dist = path.join(__dirname, '..', 'dist');
if (process.argv.includes('--serve-client') && fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res, next) => (req.path.startsWith('/api') ? next() : res.sendFile(path.join(dist, 'index.html'))));
}

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[busify] API listening on http://0.0.0.0:${PORT} · payments: ${paymentsMode().toUpperCase()}`);
});
