<p align="center">
  <img src="public/logo.png" width="110" alt="Busify logo" />
</p>

<h1 align="center">Busify — Book. Track. Travel.</h1>

<p align="center">
  Online bus booking, live tracking & seat reservations for <b>every agency in Cameroon</b>.<br/>
  Payments by <b>Campay</b> (MTN MoMo & Orange Money). 🇨
</p>

---

## 🚀 Launch it live in VS Code

```bash
# 1 — open this folder in VS Code, then in the terminal:
npm install

# 2 — start everything (API + web app):
npm run dev
```

Open **http://localhost:5173** — that's the app, live.

**Or press `F5`** in VS Code → *“Busify: launch app”* starts the servers and opens the app in Chrome automatically.

| What runs | Where |
|---|---|
| Web app (Vite + React) | `http://localhost:5173` |
| API + live-ops engine (Express + SQLite) | `http://localhost:4000` (the web app proxies `/api` to it) |

> Requires **Node.js 22+** (uses the built-in `node:sqlite` — no native modules to compile).

### Demo account
Sign in with the **“Try the demo account”** button, or:
- **Email:** `demo@busify.cm`
- **Password:** `demo1234`

It comes with a paid upcoming ticket (Douala → Yaoundé, delayed +20 min), a bus **already on the road** you can track live (Douala → Bafoussam), a completed trip, luggage tags and travel notifications. You can also register your own account (the OTP code is shown on screen in demo mode).

---

## ✅ The problems Busify solves → where to find them

| Problem | Feature in the app |
|---|---|
| Unreliable departure times | Live status badges (**On time / Delayed +Xm / Boarding**), effective departure times everywhere, delay notifications |
| Overbooking | **Seat holds** (10-min lock during checkout) + a unique seat constraint in the database — two people can never get the same seat |
| Long waiting hours | Departure countdowns, boarding alerts, “no need to wait at the park yet” delay banners |
| Difficult station access | **Nearby** tab: GPS-located terminals sorted by distance, one-tap Google Maps directions |
| Last-minute cancellations | Instant notifications + **automatic 100% refund** when an agency cancels |
| No refund transparency | Every agency publishes refund tiers; shown before payment and as an exact FCFA quote before cancelling |
| Lost luggage | **Luggage tags** (`LUG-XXXXXX`) on the ticket, scanned statuses: checked-in → in the hold → delivered |
| Poor communication | Call / WhatsApp / in-app message on every agency page and ticket |
| Uncertainty about availability | Live seat maps & “X seats left” counters that refresh while you browse |
| Unexpected route changes | Route-change & delay push notifications in the Notifications tab |
| Agency directory & pages | 12 Cameroonian agencies, each with its own page, timetable, policies and terminals |
| Digital tickets | QR + barcode e-ticket, printable, with passengers, seats, bay and luggage tags |
| Live bus tracking | Real-time map of Cameroon with moving buses, speed, ETA and journey timeline |

## 💳 Campay payments (MTN MoMo & Orange Money)

The app ships in **safe DEMO mode**: the USSD push is simulated and can be approved with a button — no real money moves.

**To go live:**
1. Create a Campay account at [campay.net](https://www.campay.net) and get your app's **permanent access token**.
2. Copy `.env.example` → `.env` and set:
   ```env
   CAMPAY_TOKEN=your_permanent_access_token
   CAMPAY_BASE_URL=https://demo.campay.net   # sandbox — use https://www.campay.net for production
   ```
3. Restart (`npm run dev`). The checkout now creates real Campay `collect` requests, polls `transaction/{ref}` for status, and refunds go through Campay `withdraw`.

Implemented against Campay's API: `POST /api/collect/`, `GET /api/transaction/{reference}/`, `POST /api/withdraw/`. Busify never sees MoMo PINs.

## 🧱 Tech & structure

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS — mobile-first blue/white design (installable PWA manifest included)
- **Backend:** Express + Node built-in SQLite (`node:sqlite`) — zero native dependencies
- **Live-ops simulator** (`server/sim.js`): advances buses every 5 s, raises delay/boarding/departure/route-change events, expires holds, completes demo payments & refunds. In production, replace it with agency GPS feeds and Campay webhooks.

```
├── server/            Express API, SQLite schema, seed data, Campay client, live simulator
│   └── data/          busify.db (auto-created, git-ignored)
├── shared/            Cities & geo helpers used by both sides
├── src/
│   ├── pages/         Splash, onboarding, auth, home, search, agencies, seats,
│   │                  passengers, checkout, tickets, tracking, nearby, profile…
│   ├── components/    Seat map, live Cameroon map, trip cards, UI kit
│   └── state/         Auth/session + toasts
└── scripts/smoke.mjs  Renders all 21 routes headlessly against the API
```

### Useful scripts
| Command | What it does |
|---|---|
| `npm run dev` | API + web app with hot reload (the daily driver) |
| `npm run build` | Type-check + production bundle to `dist/` |
| `npm start` | Serve the built app + API from one port (4000) |
| `npm run seed:reset` | Wipe the demo database (re-seeds on next start) |
| `npm run smoke` | Headless render test of every route (needs the API running) |

## 📝 Notes for a real launch
- Agency names are real Cameroonian operators; **schedules, fares, fleet positions and seat occupancy are demo data** generated on first run. Partner agencies would supply (or API-sync) their real timetables.
- Swap the OTP demo codes for an SMS gateway, and the simulator for real GPS/agency webhooks.
- Add Campay webhook handling + HTTPS + a managed database before production traffic.

<p align="center">Made for Cameroon 🇨🇲 — from Douala to Maroua.</p>
