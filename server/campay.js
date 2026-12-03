// ── Campay payments (MTN MoMo & Orange Money) ──
// Docs: https://documenter.getpostman.com/view/2391374/T1LV8PVA
//
// LIVE mode  : set CAMPAY_TOKEN (permanent access token) in .env
//              collect  → POST {base}/api/collect/
//              status   → GET  {base}/api/transaction/{reference}/
//              refund   → POST {base}/api/withdraw/
// DEMO mode  : no token → a USSD push is simulated and auto-approved after
//              ~12–20 s (or instantly via the "I approved" demo button).
import { db, tx, notify, refCode, uid } from './db.js';

const BASE = () => (process.env.CAMPAY_BASE_URL || 'https://demo.campay.net').replace(/\/$/, '');
const TOKEN = () => process.env.CAMPAY_TOKEN || '';
export const paymentsMode = () => (TOKEN() ? 'live' : 'demo');

export function normalizePhone(phone) {
  let p = String(phone || '').replace(/[\s\-().]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('00')) p = p.slice(2);
  if (/^6\d{8}$/.test(p)) p = '237' + p;
  return p;
}

export function validCmPhone(phone) {
  return /^2376\d{8}$/.test(normalizePhone(phone));
}

async function campayFetch(path, options = {}) {
  const res = await fetch(BASE() + path, {
    ...options,
    headers: {
      Authorization: `Token ${TOKEN()}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { detail: text }; }
  if (!res.ok) throw new Error(data.detail || data.message || `Campay error ${res.status}`);
  return data;
}

// Create a collect request for a booking. Returns the payment row.
export async function collect({ booking, operator, phone }) {
  const from = normalizePhone(phone);
  const amount = booking.total;
  const description = `Busify ticket ${booking.reference}`;
  let reference, ussd, mode = paymentsMode();

  if (mode === 'live') {
    const data = await campayFetch('/api/collect/', {
      method: 'POST',
      body: JSON.stringify({
        amount: String(amount),
        currency: 'XAF',
        from,
        description,
        external_reference: booking.reference,
      }),
    });
    reference = data.reference;
    ussd = data.ussd_code || null;
    if (!reference) throw new Error('Campay did not return a payment reference.');
  } else {
    reference = refCode('CP');
    ussd = operator === 'orange' ? '#150#' : '*126#';
  }

  // one active collect per booking — supersede any earlier pending attempt
  db.prepare("UPDATE payments SET status = 'FAILED', confirmed_at = ? WHERE booking_id = ? AND status = 'PENDING'").run(Date.now(), booking.id);
  db.prepare(`INSERT INTO payments (reference, booking_id, operator, phone, amount, status, mode, ussd_code, created_at, auto_confirm_at)
    VALUES (?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?)`)
    .run(reference, booking.id, operator, from, amount, mode, ussd, Date.now(),
      mode === 'demo' ? Date.now() + 12_000 + Math.floor(Math.random() * 8_000) : null);
  db.prepare('UPDATE bookings SET payment_ref = ?, payment_method = ? WHERE id = ?')
    .run(reference, operator === 'orange' ? 'Orange Money' : 'MTN MoMo', booking.id);

  return db.prepare('SELECT * FROM payments WHERE reference = ?').get(reference);
}

// Poll Campay for a live payment's status (demo payments are advanced by the sim tick).
export async function refreshStatus(reference) {
  const p = db.prepare('SELECT * FROM payments WHERE reference = ?').get(reference);
  if (!p) return null;
  if (p.mode === 'live' && p.status === 'PENDING') {
    try {
      const data = await campayFetch(`/api/transaction/${reference}/`);
      if (data.status === 'SUCCESSFUL') finalizePayment(reference);
      else if (data.status === 'FAILED') failPayment(reference, data.reason || 'Payment was declined.');
    } catch (e) {
      console.error('[campay] status check failed:', e.message);
    }
  }
  return db.prepare('SELECT * FROM payments WHERE reference = ?').get(reference);
}

// Mark a payment successful & issue the ticket — atomically.
// The UNIQUE(trip_id, seat_no) constraint on booking_seats is the final guard
// against double booking: two concurrent confirmations can never both succeed.
export function finalizePayment(reference) {
  const p = db.prepare('SELECT * FROM payments WHERE reference = ?').get(reference);
  if (!p || p.status !== 'PENDING') return;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(p.booking_id);
  if (!booking) return;
  const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(booking.trip_id);
  const seats = JSON.parse(booking.seats);
  try {
    tx(() => {
      const ins = db.prepare('INSERT INTO booking_seats (trip_id, seat_no, booking_id) VALUES (?, ?, ?)');
      for (const s of seats) ins.run(booking.trip_id, s, booking.id); // throws on conflict
      const upd = db.prepare('UPDATE seats SET status = ? WHERE trip_id = ? AND seat_no = ?');
      for (const s of seats) upd.run('booked', booking.trip_id, s);
      db.prepare("UPDATE payments SET status = 'SUCCESSFUL', confirmed_at = ? WHERE reference = ?").run(Date.now(), reference);
      db.prepare("UPDATE bookings SET status = 'paid' WHERE id = ?").run(booking.id);
      db.prepare('DELETE FROM holds WHERE trip_id = ? AND user_id = ?').run(booking.trip_id, booking.user_id);
    });
    notify(booking.user_id, 'booking', 'Payment received — ticket issued 🎉',
      `${trip.from_city} → ${trip.to_city} · seat${seats.length > 1 ? 's' : ''} ${seats.join(', ')} · ${booking.reference}. Show the QR code at boarding.`,
      booking.trip_id, booking.id);
    const bags = JSON.parse(booking.luggage || '[]');
    if (bags.length) {
      notify(booking.user_id, 'luggage', 'Luggage tags ready 🏷️',
        `${bags.length} bag${bags.length > 1 ? 's' : ''} registered: ${bags.map((b) => b.tag).join(', ')}. Tags are on your ticket — keep them to claim your bags.`,
        booking.trip_id, booking.id);
    }
  } catch (e) {
    // Seat conflict (extremely rare thanks to holds) → fail & release
    failPayment(reference, 'Seat no longer available.');
    tx(() => {
      db.prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?").run(Date.now(), booking.id);
    });
    notify(booking.user_id, 'alert', 'Booking could not be confirmed',
      'The seat was taken during payment. You have not been charged successfully — any debit will be reversed by Campay.', booking.trip_id, booking.id);
  }
}

export function failPayment(reference, reason = 'Payment was declined.') {
  db.prepare("UPDATE payments SET status = 'FAILED', confirmed_at = ? WHERE reference = ?").run(Date.now(), reference);
  const p = db.prepare('SELECT * FROM payments WHERE reference = ?').get(reference);
  if (p) {
    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(p.booking_id);
    if (b) notify(b.user_id, 'alert', 'Payment failed', `${reason} You can retry from your pending ticket.`, b.trip_id, b.id);
  }
}

// Refund via Campay disbursement (live) or simulated (demo).
export async function refund(booking, amount) {
  const payment = booking.payment_ref
    ? db.prepare('SELECT * FROM payments WHERE reference = ?').get(booking.payment_ref)
    : null;
  let refundRef = refCode('RF');
  if (paymentsMode() === 'live' && payment) {
    try {
      const data = await campayFetch('/api/withdraw/', {
        method: 'POST',
        body: JSON.stringify({
          amount: String(amount),
          currency: 'XAF',
          to: payment.phone,
          description: `Busify refund ${booking.reference}`,
          external_reference: booking.reference + '-R',
        }),
      });
      refundRef = data.reference || refundRef;
    } catch (e) {
      console.error('[campay] withdraw failed:', e.message);
    }
  }
  db.prepare("UPDATE bookings SET refund_amount = ?, refund_status = 'processing', refund_ref = ? WHERE id = ?")
    .run(amount, refundRef, booking.id);
  return refundRef;
}
