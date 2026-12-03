// ── Live operations simulator ──
// Advances trip statuses & bus positions, raises delay / boarding / departure /
// arrival events, notifies affected passengers, expires seat holds, and
// auto-confirms demo Campay payments. Swap this out for real agency GPS feeds
// and Campay webhooks in production.
import { db, tx, notify, getMeta } from './db.js';
import { finalizePayment, failPayment } from './campay.js';

const MIN = 60_000;

export function effDepart(trip) {
  return trip.depart_at + trip.delay_min * MIN;
}

export function tripLive(trip) {
  const now = Date.now();
  const eff = effDepart(trip);
  const dur = trip.arrive_at - trip.depart_at;
  if (trip.status === 'cancelled') return { progress: trip.progress, etaMin: null, speed: 0 };
  if (now < eff) return { progress: 0, etaMin: Math.round((eff + dur - now) / MIN), speed: 0 };
  const p = Math.min(1, (now - eff) / dur);
  const speed = p >= 1 ? 0 : Math.round(52 + 26 * Math.abs(Math.sin(now / 90000 + trip.depart_at % 7)));
  return { progress: p, etaMin: Math.max(0, Math.round((eff + dur - now) / MIN)), speed };
}

function bookingsForTrip(tripId) {
  return db.prepare("SELECT * FROM bookings WHERE trip_id = ? AND status IN ('paid')").all(tripId);
}

export function tick() {
  const now = Date.now();
  tx(() => {
    // 1) expire seat holds
    db.prepare('DELETE FROM holds WHERE expires_at < ?').run(now);

    // 2) demo payments auto-confirm (simulates the customer approving the USSD push)
    const due = db.prepare("SELECT * FROM payments WHERE mode = 'demo' AND status = 'PENDING' AND auto_confirm_at <= ?").all(now);
    for (const p of due) finalizePayment(p.reference);

    // 3) refunds processing → completed (demo)
    const refunds = db.prepare("SELECT * FROM bookings WHERE refund_status = 'processing' AND cancelled_at < ?").all(now - 25_000);
    for (const b of refunds) {
      db.prepare("UPDATE bookings SET refund_status = 'refunded' WHERE id = ?").run(b.id);
      notify(b.user_id, 'refund', 'Refund sent 💸',
        `${b.refund_amount.toLocaleString()} FCFA for booking ${b.reference} has been sent back to your mobile money account.`, b.trip_id, b.id);
    }

    // 4) advance trips
    const trips = db.prepare("SELECT * FROM trips WHERE status != 'cancelled' AND depart_at > ? AND depart_at < ?").all(now - 30 * 3600_000, now + 30 * 60_000);
    for (const t of trips) {
      const eff = effDepart(t);
      const live = tripLive(t);
      let status = t.status;
      if (now >= eff && live.progress >= 1) status = 'arrived';
      else if (now >= eff) status = 'in_transit';
      else if (now >= eff - 30 * MIN) status = 'boarding';
      else status = 'scheduled';

      db.prepare('UPDATE trips SET status = ?, progress = ?, speed = ? WHERE id = ?')
        .run(status, live.progress, live.speed, t.id);

      // boarding notification (once)
      if (status === 'boarding' && !t.board_notified && t.status !== 'boarding') {
        db.prepare('UPDATE trips SET board_notified = 1 WHERE id = ?').run(t.id);
        for (const b of bookingsForTrip(t.id)) {
          notify(b.user_id, 'boarding', 'Boarding now 🎫',
            `Your ${t.from_city} → ${t.to_city} bus (${t.bus_no}) is boarding at ${t.platform}. Departure in ${Math.max(1, Math.round((eff - now) / MIN))} min.`, t.id, b.id);
        }
      }
      // departure notification (once)
      if (status === 'in_transit' && !t.depart_notified) {
        db.prepare('UPDATE trips SET depart_notified = 1 WHERE id = ?').run(t.id);
        for (const b of bookingsForTrip(t.id)) {
          notify(b.user_id, 'tracking', 'Bus departed 🚌',
            `Your bus to ${t.to_city} is on the move. Follow it live on the tracking map.`, t.id, b.id);
        }
      }
      // arrival → complete bookings
      if (status === 'arrived' && t.status !== 'arrived') {
        db.prepare("UPDATE bookings SET status = 'completed' WHERE trip_id = ? AND status = 'paid'").run(t.id);
      }
    }

    // 5a) occasional route-change alerts for booked trips
    if (Math.random() < 0.035) {
      const t = db.prepare("SELECT * FROM trips WHERE status IN ('scheduled','boarding','in_transit') AND depart_at BETWEEN ? AND ? ORDER BY RANDOM() LIMIT 1")
        .all(now - 3600_000, now + 6 * 3600_000)[0];
      if (t) {
        const riders = bookingsForTrip(t.id);
        if (riders.length) {
          const notes = [
            `Route update: the ${t.from_city} → ${t.to_city} bus will use the main highway to avoid roadworks near the toll gate. Arrival time unchanged.`,
            `Route update: a short comfort stop was added on the ${t.from_city} → ${t.to_city} route. Track the bus live for the exact position.`,
          ];
          for (const b of riders) notify(b.user_id, 'route', 'Route change notice 🛣️', notes[Math.floor(Math.random() * notes.length)], t.id, b.id);
        }
      }
    }

    // 5b) occasional operational events on upcoming trips (delays)
    if (Math.random() < 0.10) {
      const candidates = db.prepare("SELECT * FROM trips WHERE status IN ('scheduled','boarding') AND depart_at BETWEEN ? AND ? ORDER BY RANDOM() LIMIT 1")
        .all(now + 20 * MIN, now + 8 * 3600_000);
      const t = candidates[0];
      if (t && bookingsForTrip(t.id).length > 0) {
        const extra = [10, 15, 20, 25][Math.floor(Math.random() * 4)];
        db.prepare('UPDATE trips SET delay_min = delay_min + ? WHERE id = ?').run(extra, t.id);
        for (const b of bookingsForTrip(t.id)) {
          notify(b.user_id, 'delay', `Departure updated: +${extra} min`,
            `${t.from_city} → ${t.to_city} (${t.bus_no}) is running ${t.delay_min + extra} min late due to traffic. New departure time shown on your ticket.`, t.id, b.id);
        }
      }
    }

    // 6) mark luggage delivered on arrival
    const arrivedBookings = db.prepare("SELECT b.* FROM bookings b JOIN trips t ON t.id = b.trip_id WHERE t.status = 'arrived' AND b.status = 'completed' AND b.luggage IS NOT NULL").all();
    for (const b of arrivedBookings) {
      try {
        const bags = JSON.parse(b.luggage);
        if (bags.some((x) => x.status !== 'delivered')) {
          db.prepare('UPDATE bookings SET luggage = ? WHERE id = ?')
            .run(JSON.stringify(bags.map((x) => ({ ...x, status: 'delivered' }))), b.id);
        }
      } catch {}
    }
  });
}

export function startSim() {
  tick();
  setInterval(tick, 5000);
  console.log('[busify] live operations simulator running (5s tick).');
}
