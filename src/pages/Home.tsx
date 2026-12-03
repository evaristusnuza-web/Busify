import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ArrowLeftRight, MapPin, CalendarDays, Search, Ticket, Navigation, LocateFixed, Building2, ChevronRight, Luggage, Bus, Sparkles } from 'lucide-react';
import { useApp } from '../state/app';
import { api } from '../lib/api';
import { money, time, dayLabel, toDateInput, cityLabel, duration } from '../lib/format';
import type { LiveBus, PopularRoute, Trip } from '../lib/types';
import { Select, Input, Stepper, SectionHeader, usePoll } from '../components/ui';
import TripCard from '../components/TripCard';
import { Logo } from '../components/brand';

export default function Home() {
  const { user, meta, unread } = useApp();
  const nav = useNavigate();
  const [from, setFrom] = useState('Douala');
  const [to, setTo] = useState('Yaounde');
  const [date, setDate] = useState(toDateInput(Date.now()));
  const [seats, setSeats] = useState(1);
  const [popular, setPopular] = useState<PopularRoute[]>([]);
  const [departures, setDepartures] = useState<Trip[]>([]);
  const [live, setLive] = useState<LiveBus[]>([]);

  useEffect(() => {
    if (!localStorage.getItem('busify_onboarded')) nav('/splash', { replace: true });
  }, [nav]);

  useEffect(() => {
    api<{ routes: PopularRoute[] }>('/routes/popular').then((r) => setPopular(r.routes)).catch(() => {});
  }, []);
  usePoll(() => {
    api<{ trips: Trip[] }>(`/departures?city=${from}&limit=4`).then((r) => setDepartures(r.trips)).catch(() => {});
    api<{ buses: LiveBus[] }>('/live/buses').then((r) => setLive(r.buses.filter((b) => b.status === 'in_transit').slice(0, 8))).catch(() => {});
  }, 15000, [from]);

  const cities = Object.keys(meta?.cities || {});
  const search = () => nav(`/search?from=${from}&to=${to}&date=${date}&seats=${seats}`);
  const swap = () => { setFrom(to); setTo(from); };

  const actions = [
    { icon: Ticket, label: 'My Tickets', to: '/tickets', tint: 'bg-brand-50 text-brand-600' },
    { icon: Navigation, label: 'Live Track', to: '/tracking', tint: 'bg-sky-50 text-sky-600' },
    { icon: LocateFixed, label: 'Nearby', to: '/nearby', tint: 'bg-emerald-50 text-emerald-600' },
    { icon: Building2, label: 'Agencies', to: '/agencies', tint: 'bg-indigo-50 text-indigo-600' },
  ];

  return (
    <div className="pb-8">
      {/* ── Hero ── */}
      <div className="hero-gradient texture-dots relative rounded-b-[34px] px-5 pb-24 pt-5 text-white">
        <div className="texture-topo absolute inset-0 rounded-b-[34px]" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white shadow-float"><Logo size={30} /></div>
              <div>
                <p className="text-[16px] font-extrabold leading-tight">Bus<span className="text-sky-400">ify</span></p>
                <p className="text-[10px] font-bold tracking-wider text-white/50 uppercase">Cameroon 🇨🇲</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => nav('/notifications')} className="relative grid h-10 w-10 place-items-center rounded-2xl bg-white/12 backdrop-blur">
                <Bell size={18} />
                {unread > 0 && <span className="absolute -right-1 -top-1 grid h-4.5 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold" style={{ height: 18 }}>{unread}</span>}
              </button>
              <button onClick={() => nav(user ? '/profile' : '/login')} className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-sky-400 to-brand-500 text-[13px] font-extrabold">
                {user ? user.name.split(' ').map((x) => x[0]).slice(0, 2).join('') : '?'}
              </button>
            </div>
          </div>
          <div className="mt-6">
            <p className="text-[13px] font-bold text-sky-300">{user ? `Hello, ${user.name.split(' ')[0]} 👋` : 'Hello, traveller 👋'}</p>
            <h1 className="mt-1 text-[24px] font-extrabold leading-snug">Let's book your<br />next trip!</h1>
          </div>
        </div>
      </div>

      {/* ── Search card ── */}
      <div className="relative z-10 -mt-16 px-5">
        <div className="card space-y-3.5 p-5">
          <div className="relative space-y-3">
            <Select label="From" icon={<MapPin size={17} />} value={from} onChange={(e: any) => setFrom(e.target.value)}>
              {cities.map((c) => <option key={c} value={c}>{cityLabel(c)}</option>)}
            </Select>
            <button onClick={swap} className="absolute right-3 top-[52px] z-10 grid h-9 w-9 place-items-center rounded-full bg-brand-500 text-white shadow-float transition active:rotate-180">
              <ArrowLeftRight size={15} className="rotate-90" />
            </button>
            <Select label="To" icon={<MapPin size={17} />} value={to} onChange={(e: any) => setTo(e.target.value)}>
              {cities.filter((c) => c !== from).map((c) => <option key={c} value={c}>{cityLabel(c)}</option>)}
            </Select>
          </div>
          <div className="flex gap-3">
            <Input label="Date" type="date" className="flex-1" icon={<CalendarDays size={16} />} value={date} min={toDateInput(Date.now())} onChange={(e: any) => setDate(e.target.value)} />
            <div>
              <label className="label">Seats</label>
              <Stepper value={seats} onChange={setSeats} />
            </div>
          </div>
          <button onClick={search} disabled={from === to} className="btn-primary w-full px-5 py-4 text-[15px]">
            <Search size={18} /> Search buses
          </button>
          {from === to && <p className="text-center text-[11px] font-bold text-amber-600">Pick two different cities.</p>}
        </div>
      </div>

      {/* ── Quick actions ── */}
      <div className="mt-6 grid grid-cols-4 gap-3 px-5">
        {actions.map((a) => (
          <button key={a.label} onClick={() => nav(a.to)} className="flex flex-col items-center gap-2">
            <span className={`grid h-14 w-full place-items-center rounded-2xl ${a.tint} shadow-card`}><a.icon size={21} /></span>
            <span className="text-[10.5px] font-bold text-slate-500">{a.label}</span>
          </button>
        ))}
      </div>

      {/* ── Live now ── */}
      {live.length > 0 && (
        <div className="mt-7">
          <div className="px-5"><SectionHeader title="🚌 Live on the road" action="Track all" onAction={() => nav('/tracking')} /></div>
          <div className="scrollbar-hide flex gap-3 overflow-x-auto px-5 pb-1">
            {live.map((b) => (
              <button key={b.trip_id} onClick={() => nav('/tracking')} className="w-[190px] shrink-0 rounded-2xl border border-brand-100 bg-white p-3.5 text-left shadow-card">
                <div className="flex items-center justify-between">
                  <span className="chip bg-sky-50 text-sky-600"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" /> LIVE</span>
                  <span className="text-[10px] font-extrabold text-slate-400">{b.speed} km/h</span>
                </div>
                <p className="mt-2 truncate text-[12.5px] font-extrabold text-slate-700">{cityLabel(b.from)} → {cityLabel(b.to)}</p>
                <p className="text-[10.5px] font-bold text-slate-400">{b.agency}</p>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-brand-50">
                  <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${Math.round(b.progress * 100)}%`, background: b.color }} />
                </div>
                <p className="mt-1.5 text-[10px] font-bold text-slate-400">{Math.round(b.progress * 100)}% · ETA {b.eta_min != null ? duration(b.eta_min) : '—'}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Popular routes ── */}
      <div className="mt-7 px-5">
        <SectionHeader title="Popular routes" action="See agencies" onAction={() => nav('/agencies')} />
        <div className="grid grid-cols-2 gap-3">
          {popular.slice(0, 6).map((r) => (
            <button key={r.from + r.to} onClick={() => nav(`/search?from=${r.from}&to=${r.to}&date=${date}&seats=1`)}
              className="card texture-dots-blue relative overflow-hidden p-4 text-left transition hover:shadow-float">
              <div className="absolute -right-3 -top-3 h-14 w-14 rounded-full bg-brand-50" />
              <p className="relative text-[13px] font-extrabold text-slate-800">{cityLabel(r.from)}</p>
              <p className="relative flex items-center gap-1 text-[11px] font-bold text-slate-400">
                <ChevronRight size={11} className="rotate-90" /> {cityLabel(r.to)}
              </p>
              <p className="relative mt-2.5 text-[13px] font-extrabold text-brand-600">from {money(r.from_price)}</p>
              <p className="relative text-[10px] font-bold text-slate-400">{r.agencies} agencies · {r.km} km</p>
            </button>
          ))}
        </div>
      </div>

      {/* ── Luggage promo ── */}
      <div className="mt-7 px-5">
        <button onClick={() => nav('/tickets')} className="hero-gradient-soft texture-waves relative w-full overflow-hidden rounded-3xl p-5 text-left text-white shadow-float">
          <div className="texture-diagonal absolute inset-0" />
          <div className="relative flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15"><Luggage size={22} /></span>
            <div className="flex-1">
              <p className="text-[14px] font-extrabold">Never lose a bag again</p>
              <p className="mt-0.5 text-[11.5px] font-semibold leading-relaxed text-white/70">Every luggage gets a scannable tag on your ticket — tracked from check-in to delivery.</p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-white/60" />
          </div>
        </button>
      </div>

      {/* ── Next departures ── */}
      <div className="mt-7 px-5">
        <SectionHeader title={`Next departures · ${cityLabel(from)}`} action="View all" onAction={search} />
        <div className="space-y-3">
          {departures.map((t) => <TripCard key={t.id} trip={t} compact onClick={() => nav(`/trip/${t.id}`)} />)}
        </div>
      </div>

      <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[10.5px] font-bold text-slate-300">
        <Sparkles size={12} /> Payments secured by Campay · MTN MoMo & Orange Money
      </p>
    </div>
  );
}
