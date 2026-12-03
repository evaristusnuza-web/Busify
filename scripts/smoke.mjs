// Runtime smoke test: renders every route in jsdom against the live API.
// Run: node scripts/smoke.mjs   (requires the API on :4000)
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

const API = 'http://127.0.0.1:4000';
const realFetch = globalThis.fetch;

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost:5173/', pretendToBeVisual: true,
});
const { window } = dom;
const define = (k, v) => Object.defineProperty(globalThis, k, { value: v, writable: true, configurable: true });
define('window', window);
define('document', window.document);
define('navigator', window.navigator);
globalThis.localStorage = window.localStorage;
globalThis.sessionStorage = window.sessionStorage;
globalThis.HTMLElement = window.HTMLElement;
globalThis.HTMLInputElement = window.HTMLInputElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.SVGElement = window.SVGElement;
globalThis.MutationObserver = window.MutationObserver;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 16);
globalThis.cancelAnimationFrame = clearTimeout;
window.scrollTo = () => {};
window.HTMLElement.prototype.scrollTo = () => {};
globalThis.fetch = (url, opts) => realFetch(String(url).startsWith('/') ? API + url : url, opts);
window.fetch = globalThis.fetch;
window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));

const errors = [];
const origError = console.error;
console.error = (...a) => { const s = a.map(String).join(' '); if (!s.includes('not wrapped in act') && !s.includes('Not implemented')) errors.push(s.slice(0, 300)); origError('[console.error]', s.slice(0, 200)); };
window.addEventListener('error', (e) => errors.push('window: ' + e.message));

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const React = (await import('react')).default;
const { createRoot } = await import('react-dom/client');
const { default: App } = await vite.ssrLoadModule('/src/App.tsx');

const root = createRoot(document.getElementById('root'));
root.render(React.createElement(App));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(1800);

async function go(path, expect, wait = 1300) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new window.PopStateEvent('popstate', { state: {} }));
  await sleep(wait);
  const text = document.body.textContent || '';
  const ok = expect.some((e) => text.includes(e));
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${path}  ${ok ? '' : '— expected one of: ' + expect.join(' | ') + ' — got: ' + text.slice(0, 140)}`);
  return ok;
}

let pass = 0, total = 0;
const check = async (p, e, w) => { total++; if (await go(p, e, w)) pass++; };

// guest routes
localStorage.setItem('busify_onboarded', '1');
await check('/', ["Let's book your", 'next trip']);
await check('/search?from=Douala&to=Yaounde&date=' + new Date().toISOString().slice(0, 10) + '&seats=1', ['FCFA', 'No buses'], 2200);
await check('/agencies', ['Bus agencies', 'General Express'], 1800);
await check('/agencies/finexs-voyages', ['Finexs Voyages', 'refund'], 1800);
await check('/tracking', ['Live tracking', 'on the road'], 2000);
await check('/nearby', ['Nearby agencies', 'km away'], 1800);
await check('/tickets', ['Sign in to see your tickets']);
await check('/notifications', ['Sign in for travel alerts']);
await check('/profile', ['My profile', 'Sign in']);
await check('/login', ['Welcome back']);
await check('/register', ['Get started today']);
await check('/forgot', ['Forgot password']);
await check('/list-agency', ['List your agency', 'Why join Busify']);
await check('/onboarding', ['Every agency', 'One app']);

// sign in as demo via API, then authed routes
const login = await (await realFetch(API + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'demo@busify.cm', password: 'demo1234' }) })).json();
localStorage.setItem('busify_token', login.token);
// remount so AppProvider picks up the session, exactly like a fresh page load after login
root.unmount();
const root2 = createRoot(document.getElementById('root'));
root2.render(React.createElement(App));
await sleep(1800);
const authFetch = (p) => realFetch(API + p, { headers: { Authorization: 'Bearer ' + login.token } }).then((r) => r.json());
const bookings = (await authFetch('/api/bookings')).bookings;
const upcoming = bookings.find((b) => b.status === 'paid' && b.trip.status !== 'arrived' && b.trip.status !== 'in_transit');
const live = bookings.find((b) => b.trip.status === 'in_transit');
const trips = (await authFetch('/api/trips?from=Douala&to=Yaounde')).trips;

await check('/', ['Hello, Caleb'], 2000);
await check('/tickets', ['My tickets', 'Douala'], 2000);
if (upcoming) await check('/ticket/' + upcoming.id, ['e-ticket', 'Passengers', 'Luggage tags'], 2000);
if (live) await check('/tracking/' + live.id, ['Journey timeline', 'km/h'], 2200);
if (trips[0]) await check('/trip/' + trips[0].id, ['Choose your seats', 'Available'], 2200);
await check('/notifications', ['Notifications', 'Welcome to Busify'], 2000);
await check('/profile', ['Caleb Ndifor', 'Trips taken'], 2000);

console.log(`\n${pass}/${total} routes passed. Runtime errors: ${errors.length}`);
if (errors.length) console.log(errors.slice(0, 8).join('\n---\n'));
await vite.close();
process.exit(pass === total && errors.length === 0 ? 0 : 1);
