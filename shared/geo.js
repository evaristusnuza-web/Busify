// Shared geo helpers (server + client)
import { CITIES } from './cities.js';

const RAD = Math.PI / 180;

export function haversineKm(a, b) {
  const dLat = (b.lat - a.lat) * RAD;
  const dLng = (b.lng - a.lng) * RAD;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(s));
}

// Road distance ≈ straight line × winding factor
export function roadKm(from, to) {
  return Math.round(haversineKm(CITIES[from], CITIES[to]) * 1.28);
}

// Stylized route: quadratic bezier between two cities, bowed perpendicular by `curve`
export function routeControl(from, to, curve = 0.18) {
  const a = CITIES[from];
  const b = CITIES[to];
  const mx = (a.lng + b.lng) / 2;
  const my = (a.lat + b.lat) / 2;
  const dx = b.lng - a.lng;
  const dy = b.lat - a.lat;
  return { lng: mx - dy * curve, lat: my + dx * curve };
}

export function routePoint(from, to, t, curve = 0.18) {
  const a = CITIES[from];
  const b = CITIES[to];
  const c = routeControl(from, to, curve);
  const u = 1 - t;
  return {
    lng: u * u * a.lng + 2 * u * t * c.lng + t * t * b.lng,
    lat: u * u * a.lat + 2 * u * t * c.lat + t * t * b.lat,
  };
}

// Equirectangular projection tuned for Cameroon → SVG units (viewBox 0 0 400 560)
export const MAP_W = 400;
export const MAP_H = 560;
const LNG_MIN = 8.2, LNG_MAX = 16.3, LAT_MIN = 1.5, LAT_MAX = 13.2;
export function project(lng, lat) {
  const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * MAP_W;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_H;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

export function formatXAF(n) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n) + ' FCFA';
}
