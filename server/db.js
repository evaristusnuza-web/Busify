// ── Busify database (Node built-in SQLite, zero native deps) ──
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'busify.db'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, phone TEXT,
  password_hash TEXT NOT NULL, verified INTEGER DEFAULT 0, otp TEXT, reset_code TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS agencies (
  id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, short TEXT,
  tagline TEXT, color TEXT, color2 TEXT, rating REAL, reviews INTEGER,
  phone TEXT, whatsapp TEXT, email TEXT, about TEXT, amenities TEXT,
  founded INTEGER, fleet INTEGER, verified INTEGER DEFAULT 0,
  refund_policy TEXT, luggage_policy TEXT
);
CREATE TABLE IF NOT EXISTS stations (
  id TEXT PRIMARY KEY, agency_id TEXT NOT NULL, city TEXT NOT NULL,
  name TEXT, address TEXT, lat REAL, lng REAL
);
CREATE TABLE IF NOT EXISTS routes (
  id TEXT PRIMARY KEY, agency_id TEXT NOT NULL, from_city TEXT, to_city TEXT, times TEXT
);
CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY, agency_id TEXT NOT NULL, from_city TEXT NOT NULL, to_city TEXT NOT NULL,
  depart_at INTEGER NOT NULL, arrive_at INTEGER NOT NULL, price INTEGER NOT NULL,
  bus_type TEXT NOT NULL, bus_no TEXT, seats_total INTEGER, status TEXT DEFAULT 'scheduled',
  delay_min INTEGER DEFAULT 0, platform TEXT, distance_km INTEGER, duration_min INTEGER,
  progress REAL DEFAULT 0, speed REAL DEFAULT 0, curve REAL DEFAULT 0.18,
  cancel_reason TEXT, board_notified INTEGER DEFAULT 0, depart_notified INTEGER DEFAULT 0,
  delay_notified INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_trips_search ON trips (from_city, to_city, depart_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_trips_unique ON trips (agency_id, from_city, to_city, depart_at);
CREATE TABLE IF NOT EXISTS seats (
  trip_id TEXT NOT NULL, seat_no INTEGER NOT NULL, status TEXT DEFAULT 'available',
  PRIMARY KEY (trip_id, seat_no)
);
CREATE TABLE IF NOT EXISTS holds (
  id TEXT PRIMARY KEY, trip_id TEXT NOT NULL, user_id TEXT NOT NULL,
  seats TEXT NOT NULL, expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY, reference TEXT UNIQUE NOT NULL, user_id TEXT NOT NULL, trip_id TEXT NOT NULL,
  seats TEXT NOT NULL, passengers TEXT NOT NULL, contact TEXT NOT NULL, luggage TEXT,
  amount INTEGER NOT NULL, fee INTEGER NOT NULL, total INTEGER NOT NULL,
  status TEXT DEFAULT 'pending_payment', payment_method TEXT, payment_ref TEXT,
  refund_amount INTEGER, refund_status TEXT, refund_ref TEXT,
  created_at INTEGER NOT NULL, cancelled_at INTEGER
);
CREATE TABLE IF NOT EXISTS booking_seats (
  trip_id TEXT NOT NULL, seat_no INTEGER NOT NULL, booking_id TEXT NOT NULL,
  PRIMARY KEY (trip_id, seat_no)
);
CREATE TABLE IF NOT EXISTS payments (
  reference TEXT PRIMARY KEY, booking_id TEXT NOT NULL, operator TEXT, phone TEXT,
  amount INTEGER NOT NULL, status TEXT DEFAULT 'PENDING', mode TEXT DEFAULT 'demo',
  ussd_code TEXT, created_at INTEGER NOT NULL, confirmed_at INTEGER, auto_confirm_at INTEGER
);
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, type TEXT NOT NULL, title TEXT NOT NULL,
  body TEXT, trip_id TEXT, booking_id TEXT, read INTEGER DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications (user_id, created_at);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY, agency_id TEXT NOT NULL, user_id TEXT NOT NULL,
  body TEXT NOT NULL, reply TEXT, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS agency_applications (
  id TEXT PRIMARY KEY, name TEXT, city TEXT, phone TEXT, email TEXT, note TEXT, created_at INTEGER
);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
`);

export const uid = () => crypto.randomUUID();
export const token = () => crypto.randomBytes(32).toString('hex');
export const refCode = (prefix) =>
  prefix + '-' + crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6);

export function getMeta(key) {
  const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key);
  return row ? row.value : null;
}
export function setMeta(key, value) {
  db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value));
}

export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export function notify(userId, type, title, body, tripId = null, bookingId = null) {
  db.prepare(
    'INSERT INTO notifications (id, user_id, type, title, body, trip_id, booking_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(uid(), userId, type, title, body, tripId, bookingId, Date.now());
}

// Deterministic RNG for reproducible seeds
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
