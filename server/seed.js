// ── Seed & timetable generation ──
import { db, uid, getMeta, setMeta, tx, mulberry32, notify, refCode } from './db.js';
import { AGENCIES, terminalFor, terminalCoords, BUS_TYPES } from './data.js';
import { CITIES } from '../shared/cities.js';
import { roadKm } from '../shared/geo.js';
import bcrypt from 'bcryptjs';

const MIN = 60_000;

function priceFor(km, type) {
  const base = 1000 + km * 11;
  return Math.round((base * BUS_TYPES[type].multiplier) / 25) * 25;
}
function durationFor(km) {
  return Math.round((km / 58) * 60 + Math.floor(km / 200) * 12);
}

function makeTrip(agencyId, short, from, to, departAt, type, rng) {
  const km = roadKm(from, to);
  const dur = durationFor(km);
  const bt = BUS_TYPES[type];
  const seatsTotal = bt.rows * (bt.cols[0] + bt.cols[1]);
  const id = uid();
  const plateRegion = { Douala: 'LT', Yaounde: 'CE', Bafoussam: 'OU', Bamenda: 'NW', Buea: 'SW', Garoua: 'NO', Maroua: 'EN', Ngaoundere: 'AD', Bertoua: 'ES' }[from] || 'LT';
  const busNo = `${plateRegion} ${100 + Math.floor(rng() * 880)} ${'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(rng() * 22)]}${'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(rng() * 22)]}`;
  const curve = (from < to ? 1 : -1) * (0.12 + rng() * 0.12);
  const ins = db.prepare(`INSERT OR IGNORE INTO trips
    (id, agency_id, from_city, to_city, depart_at, arrive_at, price, bus_type, bus_no, seats_total, platform, distance_km, duration_min, curve)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const res = ins.run(id, agencyId, from, to, departAt, departAt + dur * MIN, priceFor(km, type), type, busNo, seatsTotal, 'Bay ' + (1 + Math.floor(rng() * 12)), km, dur, curve);
  if (res.changes === 0) return null;
  const seatIns = db.prepare('INSERT INTO seats (trip_id, seat_no, status) VALUES (?, ?, ?)');
  const hoursAway = (departAt - Date.now()) / 3_600_000;
  const occ = hoursAway < 6 ? 0.25 + rng() * 0.45 : 0.04 + rng() * 0.3;
  for (let s = 1; s <= seatsTotal; s++) {
    seatIns.run(id, s, rng() < occ ? 'booked' : 'available');
  }
  return id;
}

function dayAt(offset, hhmm) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  const [h, m] = hhmm.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

export function ensureTimetables() {
  const rng = mulberry32(20261103);
  const agencies = db.prepare('SELECT id, short FROM agencies').all();
  const routes = db.prepare('SELECT * FROM routes').all();
  const byId = Object.fromEntries(agencies.map((a) => [a.id, a]));
  tx(() => {
    for (const r of routes) {
      const times = JSON.parse(r.times);
      for (let day = 0; day < 7; day++) {
        times.forEach((t, i) => {
          const depart = dayAt(day, t);
          if (depart < Date.now() + 15 * MIN) return;
          const type = i % 3 === 0 ? 'vip' : i % 3 === 1 ? 'express' : 'classic';
          makeTrip(r.agency_id, byId[r.agency_id].short, r.from_city, r.to_city, depart, type, rng);
        });
      }
    }
  });
}

// Guarantee some buses are live on the map whenever the server starts
export function ensureLiveBuses() {
  const live = db.prepare("SELECT COUNT(*) c FROM trips WHERE status IN ('in_transit','boarding')").get().c;
  if (live > 0) return;
  const rng = mulberry32(Date.now() % 100000);
  const picks = [
    ['finexs-voyages', 'Douala', 'Bafoussam', -95, 'vip'],
    ['general-express', 'Douala', 'Yaounde', -60, 'express'],
    ['touristique-express', 'Yaounde', 'Ngaoundere', -230, 'vip'],
    ['musango', 'Douala', 'Buea', -25, 'express'],
    ['mondial-express', 'Yaounde', 'Douala', -140, 'vip'],
    ['amour-mezam', 'Douala', 'Bamenda', -12, 'classic'],
    ['guaranti-express', 'Bafoussam', 'Bamenda', -35, 'express'],
    ['buca-voyages', 'Buea', 'Douala', -8, 'express'],
  ];
  tx(() => {
    for (const [slug, from, to, offMin, type] of picks) {
      const a = db.prepare('SELECT id, short FROM agencies WHERE slug = ?').get(slug);
      if (a) makeTrip(a.id, a.short, from, to, Date.now() + offMin * MIN, type, rng);
    }
  });
}

export function seed() {
  if (getMeta('seeded') === '1') return;
  console.log('[busify] seeding database…');
  const rng = mulberry32(42);

  tx(() => {
    const aIns = db.prepare(`INSERT INTO agencies
      (id, slug, name, short, tagline, color, color2, rating, reviews, phone, whatsapp, email, about, amenities, founded, fleet, verified, refund_policy, luggage_policy)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const sIns = db.prepare('INSERT INTO stations (id, agency_id, city, name, address, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const rIns = db.prepare('INSERT INTO routes (id, agency_id, from_city, to_city, times) VALUES (?, ?, ?, ?, ?)');

    AGENCIES.forEach((a, ai) => {
      const id = uid();
      aIns.run(id, a.slug, a.name, a.short, a.tagline, a.color, a.color2, a.rating, a.reviews,
        a.phone, a.whatsapp, a.email, a.about, JSON.stringify(a.amenities), a.founded, a.fleet,
        a.verified ? 1 : 0, JSON.stringify(a.refund), a.luggage_policy);
      a.cities.forEach((city, ci) => {
        const coords = terminalCoords(city, ai * 7 + ci * 13 + 3);
        sIns.run(uid(), id, city, `${a.short} ${terminalFor(ai, city, ci)}`, `${terminalFor(ai, city, ci)}, ${city}`, coords.lat, coords.lng);
      });
      for (const r of a.routes) {
        rIns.run(uid(), id, r.from, r.to, JSON.stringify(r.times));
        // reverse direction inherits mirrored times when not explicitly defined
        const hasReverse = a.routes.some((x) => x.from === r.to && x.to === r.from);
        if (!hasReverse) {
          const mirrored = r.times.map((t) => {
            const [h, m] = t.split(':').map(Number);
            return `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
          });
          rIns.run(uid(), id, r.to, r.from, JSON.stringify(mirrored));
        }
      }
    });

    // ── Demo account ──
    const demoId = uid();
    db.prepare('INSERT INTO users (id, name, email, phone, password_hash, verified, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
      .run(demoId, 'Caleb Ndifor', 'demo@busify.cm', '+237670123456', bcrypt.hashSync('demo1234', 10), Date.now());
    setMeta('demo_user_id', demoId);
  });

  ensureTimetables();

  // ── Demo bookings for the demo account ──
  const demoId = getMeta('demo_user_id');
  const rng2 = mulberry32(777);
  const bookDemo = (slug, from, to, offMin, type, seatNos, status, luggage) => {
    const a = db.prepare('SELECT * FROM agencies WHERE slug = ?').get(slug);
    const tripId = makeTrip(a.id, a.short, from, to, Date.now() + offMin * MIN, type, rng2);
    if (!tripId) return null;
    const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
    const amount = trip.price * seatNos.length;
    const fee = 100 * seatNos.length;
    const bookingId = uid();
    const reference = refCode('BSF');
    const payRef = refCode('CP');
    const passengers = seatNos.map((s, i) => ({
      seat: s, name: i === 0 ? 'Caleb Ndifor' : 'Emilienne Ndifor', id_number: i === 0 ? '119887654' : '120443219',
    }));
    const bags = luggage.map((l, i) => ({
      tag: refCode('LUG'), description: l.desc, weight: l.kg, status: offMin < 0 ? 'loaded' : 'checked_in',
    }));
    tx(() => {
      db.prepare(`INSERT INTO bookings (id, reference, user_id, trip_id, seats, passengers, contact, luggage, amount, fee, total, status, payment_method, payment_ref, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(bookingId, reference, demoId, tripId, JSON.stringify(seatNos), JSON.stringify(passengers),
          JSON.stringify({ name: 'Caleb Ndifor', phone: '+237670123456', email: 'demo@busify.cm' }),
          JSON.stringify(bags), amount, fee, amount + fee, status,
          'MTN MoMo', payRef, Date.now() - 3600_000);
      for (const s of seatNos) {
        db.prepare("UPDATE seats SET status = 'booked' WHERE trip_id = ? AND seat_no = ?").run(tripId, s);
        db.prepare('INSERT OR REPLACE INTO booking_seats (trip_id, seat_no, booking_id) VALUES (?, ?, ?)').run(tripId, s, bookingId);
      }
      db.prepare("INSERT INTO payments (reference, booking_id, operator, phone, amount, status, mode, created_at, confirmed_at) VALUES (?, ?, 'MTN', '+237670123456', ?, 'SUCCESSFUL', 'demo', ?, ?)")
        .run(payRef, bookingId, amount + fee, Date.now() - 3600_000, Date.now() - 3590_000);
    });
    return { bookingId, tripId, reference };
  };

  const upcoming = bookDemo('general-express', 'Douala', 'Yaounde', 105, 'vip', [4, 5], 'paid', [
    { desc: 'Blue suitcase', kg: 14 }, { desc: 'Laptop backpack', kg: 5 },
  ]);
  const inTransit = bookDemo('finexs-voyages', 'Douala', 'Bafoussam', -70, 'vip', [7], 'paid', [
    { desc: 'Grey travel bag', kg: 11 },
  ]);
  bookDemo('mondial-express', 'Yaounde', 'Douala', -26 * 60, 'express', [10], 'completed', []);

  if (upcoming) {
    db.prepare('UPDATE trips SET delay_min = 20 WHERE id = ?').run(upcoming.tripId);
    notify(demoId, 'delay', 'Departure updated: +20 min', `Your General Express bus to Yaounde now departs 20 minutes later. We'll keep you posted.`, upcoming.tripId, upcoming.bookingId);
    notify(demoId, 'booking', 'Booking confirmed 🎉', `Ticket ${upcoming.reference} · Douala → Yaounde · Seats 4, 5. Show the QR code at boarding.`, upcoming.tripId, upcoming.bookingId);
  }
  if (inTransit) {
    notify(demoId, 'tracking', 'Your bus is on the move 🚌', 'Finexs VIP to Bafoussam has departed Douala. Track it live on the map.', inTransit.tripId, inTransit.bookingId);
    notify(demoId, 'luggage', 'Luggage loaded ✓', 'Your grey travel bag (tag on ticket) was scanned into the hold at Ndokoti Park.', inTransit.tripId, inTransit.bookingId);
  }
  notify(demoId, 'welcome', 'Welcome to Busify 👋', 'Book seats, pay with MoMo, track your bus live and never lose a luggage tag again. Akwaaba!');

  setMeta('seeded', '1');
  console.log('[busify] seed complete.');
}
