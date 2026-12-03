import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Navigation, Gauge, Timer, Phone, Share2, Ticket as TicketIcon, ChevronRight, Bus, MapPin, Check, ArrowLeft } from 'lucide-react';
import { api } from '../lib/api';
import type { Booking, LiveBus } from '../lib/types';
import { duration, time, cityLabel, dayLabel, money } from '../lib/format';
import { Spinner, usePoll, EmptyState, Button } from '../components/ui';
import CameroonMap, { MapBus } from '../components/CameroonMap';
import { AgencyBadge, StatusBadge } from '../components/brand';
import { useApp } from '../state/app';
import { useToast } from '../state/toast';

export function Tracking() {
  const nav = useNavigate();
  const { user } = useApp();
  const [buses, setBuses] = useState<LiveBus[] | null>(null);
  const [mine, setMine] = useState<Booking[]>([]);
  const [selected, setSelected] = useState<MapBus | null>(null);

  usePoll(() => {
    api<{ buses: LiveBus[] }>('/live/buses').then((r) => {
      setBuses(r.buses);
      setSelected((s) => s ? r.buses.find((b) => b.trip_id === s.trip_id) || s : null);
    }).catch(() => setBuses([]));
  }, 5000, []);
  usePoll(() => {
    if (!user) return;
    api<{ bookings: Booking[] }>('/bookings').then((r) =>
      setMine(r.bookings.filter((b) => b.status === 'paid' && ['scheduled', 'boarding', 'in_transit'].includes(b.trip.status)))
    ).catch(() => {});
  }, 20000, [user?.id]);

  return (
    <div className="pb-8">
      <div className="hero-gradient texture-grid relative rounded-b-[30px] px-5 pb-5 pt-6 text-white">
        <div className="texture-dots absolute inset-0 rounded-b-[30px]" />
        <div className="relative">
          <h1 className="text-[22px] font-extrabold">Live tracking</h1>
          <p className="mt-0.5 text-[12px] font-semibold text-white/60">
            {buses ? `${buses.filter((b) => b.status === 'in_transit').length} buses on the road right now` : 'Connecting to the fleet…'}
          </p>
          {mine.length > 0 && (
            <div className="scrollbar-hide -mx-1 mt-3.5 flex gap-2 overflow-x-auto px-1">
              {mine.map((b) => (
                <button key={b.id} onClick={() => nav(`/tracking/${b.id}`)}
                  className="flex shrink-0 items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-left text-brand-800 shadow-float">
                  <span className={`h-2 w-2 rounded-full ${b.trip.status === 'in_transit' ? 'animate-pulse bg-sky-500' : 'bg-brand-400'}`} />
                  <div>
                    <p className="text-[11.5px] font-extrabold">{cityLabel(b.trip.from_city)} → {cityLabel(b.trip.to_city)}</p>
                    <p className="text-[9.5px] font-bold text-slate-400">My bus · {b.trip.bus_no}</p>
                  </div>
                  <ChevronRight size={14} className="text-slate-300" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 px-5">
        <div className="card overflow-hidden">
          <div className="bg-gradient-to-b from-sky-50 to-brand-50 p-2">
            {buses === null ? <Spinner /> : (
              <CameroonMap buses={buses} onBusClick={(b) => setSelected(b)} selectedId={selected?.trip_id} />
            )}
          </div>
          {selected ? (
            <div className="border-t border-slate-100 p-4 animate-fade-in">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-2xl text-white" style={{ background: selected.color }}><Bus size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-extrabold text-slate-800">{cityLabel(selected.from)} → {cityLabel(selected.to)}</p>
                  <p className="text-[11px] font-bold text-slate-400">{selected.agency} · {selected.bus_no}</p>
                </div>
                <StatusBadge status={selected.status as any} size="xs" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 py-2"><p className="text-[13px] font-extrabold text-slate-800">{Math.round(selected.progress * 100)}%</p><p className="text-[9.5px] font-bold text-slate-400">of route</p></div>
                <div className="rounded-xl bg-slate-50 py-2"><p className="text-[13px] font-extrabold text-slate-800">{selected.speed} km/h</p><p className="text-[9.5px] font-bold text-slate-400">speed</p></div>
                <div className="rounded-xl bg-slate-50 py-2"><p className="text-[13px] font-extrabold text-slate-800">{selected.eta_min != null ? duration(selected.eta_min) : '—'}</p><p className="text-[9.5px] font-bold text-slate-400">to arrival</p></div>
              </div>
              <button onClick={() => nav(`/search?from=${selected.from}&to=${selected.to}&date=${new Date().toISOString().slice(0, 10)}&seats=1`)}
                className="btn-secondary mt-3 w-full px-4 py-2.5 text-[12px]">Book this route <ChevronRight size={14} /></button>
            </div>
          ) : (
            <p className="border-t border-slate-100 px-4 py-3 text-center text-[11px] font-bold text-slate-400">Tap a bus on the map for details</p>
          )}
        </div>

        <div className="mt-5">
          <h2 className="mb-3 text-[15px] font-extrabold text-slate-800">On the road</h2>
          <div className="space-y-2.5">
            {(buses || []).filter((b) => b.status === 'in_transit').map((b) => (
              <button key={b.trip_id} onClick={() => setSelected(b)} className="card flex w-full items-center gap-3 p-3.5 text-left">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-extrabold text-white" style={{ background: b.color }}>{b.short}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-extrabold text-slate-700">{cityLabel(b.from)} → {cityLabel(b.to)}</p>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${b.progress * 100}%`, background: b.color }} />
                  </div>
                </div>
                <div className="text-right text-[10.5px] font-bold text-slate-400">
                  <p className="text-[12px] font-extrabold text-slate-700">{b.eta_min != null ? duration(b.eta_min) : '—'}</p>
                  ETA
                </div>
              </button>
            ))}
            {buses && buses.filter((b) => b.status === 'in_transit').length === 0 && (
              <EmptyState icon={<Bus size={24} />} title="No buses moving right now" text="Buses appear here as soon as they depart. Boarding buses show on the map too." />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TrackingDetail() {
  const { bookingId } = useParams();
  const nav = useNavigate();
  const { toast } = useToast();
  const [b, setB] = useState<Booking | null>(null);

  usePoll(() => {
    api<{ booking: Booking }>(`/bookings/${bookingId}`).then((r) => setB(r.booking)).catch((e) => toast(e.message, 'error'));
  }, 5000, [bookingId]);

  const bus: MapBus | null = useMemo(() => b ? {
    trip_id: b.trip.id, bus_no: b.trip.bus_no, from: b.trip.from_city, to: b.trip.to_city,
    status: b.trip.status, color: b.agency.color, progress: b.trip.progress,
    position: b.position, curve: b.trip.curve, speed: b.trip.speed, eta_min: b.trip.eta_min,
  } : null, [b]);

  if (!b || !bus) return <Spinner className="pt-24" />;
  const t = b.trip;
  const steps = [
    { label: 'Scheduled', at: t.depart_at, done: true },
    { label: 'Boarding', at: t.eff_depart_at - 30 * 60000, done: ['boarding', 'in_transit', 'arrived'].includes(t.status) },
    { label: 'Departed', at: t.eff_depart_at, done: ['in_transit', 'arrived'].includes(t.status) },
    { label: 'Arrived', at: t.eff_arrive_at, done: t.status === 'arrived' },
  ];

  const share = async () => {
    const text = `Track my Busify bus ${t.bus_no} (${cityLabel(t.from_city)} → ${cityLabel(t.to_city)}): ${window.location.href}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Busify live tracking', text, url: window.location.href });
      else { await navigator.clipboard.writeText(text); toast('Tracking link copied!', 'success'); }
    } catch { /* cancelled */ }
  };

  return (
    <div className="pb-10">
      <div className="hero-gradient texture-dots rounded-b-[30px] px-5 pb-5 pt-4 text-white">
        <div className="flex items-center gap-3">
          <button onClick={() => nav(-1)} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/15"><ArrowLeft size={18} /></button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[16px] font-extrabold">{cityLabel(t.from_city)} → {cityLabel(t.to_city)}</h1>
            <p className="text-[11px] font-bold text-white/60">{b.agency.name} · {t.bus_no}</p>
          </div>
          <StatusBadge status={t.status} delay={t.delay_min} size="xs" />
        </div>
      </div>

      <div className="space-y-4 px-5 pt-4">
        <div className="card overflow-hidden">
          <div className="bg-gradient-to-b from-sky-50 to-brand-50 p-2">
            <CameroonMap buses={[bus]} highlight={{ from: t.from_city, to: t.to_city, curve: t.curve, color: b.agency.color }} selectedId={t.id} />
          </div>
          <div className="grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 text-center">
            <div className="py-3.5">
              <p className="flex items-center justify-center gap-1 text-[15px] font-extrabold text-slate-800"><Gauge size={14} className="text-brand-400" /> {t.speed}</p>
              <p className="text-[9.5px] font-bold uppercase tracking-wide text-slate-400">km/h</p>
            </div>
            <div className="py-3.5">
              <p className="flex items-center justify-center gap-1 text-[15px] font-extrabold text-brand-600"><Timer size={14} /> {t.eta_min != null ? duration(t.eta_min) : '—'}</p>
              <p className="text-[9.5px] font-bold uppercase tracking-wide text-slate-400">{t.status === 'in_transit' ? 'to arrival' : t.status === 'arrived' ? 'arrived' : 'to arrival est.'}</p>
            </div>
            <div className="py-3.5">
              <p className="text-[15px] font-extrabold text-slate-800">{Math.round(t.progress * 100)}%</p>
              <p className="text-[9.5px] font-bold uppercase tracking-wide text-slate-400">of {t.distance_km} km</p>
            </div>
          </div>
          <div className="px-4 pb-4">
            <div className="h-2.5 overflow-hidden rounded-full bg-brand-50">
              <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${Math.max(2, t.progress * 100)}%`, background: `linear-gradient(90deg, ${b.agency.color}, #38BDF8)` }} />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] font-bold text-slate-400">
              <span>{cityLabel(t.from_city)}</span><span>{cityLabel(t.to_city)}</span>
            </div>
          </div>
        </div>

        {t.delay_min > 0 && ['scheduled', 'boarding'].includes(t.status) && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] font-bold text-amber-700">
            ⏱ Running {t.delay_min} min late — new departure {time(t.eff_depart_at)}. No need to wait at the park yet.
          </div>
        )}
        {t.status === 'boarding' && (
          <div className="rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-[12px] font-bold text-brand-700">
            🎫 Boarding now at {t.platform}, {b.from_station?.name}. Departs {time(t.eff_depart_at)}.
          </div>
        )}

        <div className="card p-4">
          <p className="mb-3 text-[13.5px] font-extrabold text-slate-800">Journey timeline</p>
          <div className="space-y-0">
            {steps.map((s, i) => (
              <div key={s.label} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className={`grid h-6 w-6 place-items-center rounded-full ${s.done ? 'bg-brand-500 text-white' : 'border-2 border-slate-200 bg-white text-transparent'}`}>
                    <Check size={13} />
                  </span>
                  {i < steps.length - 1 && <span className={`w-0.5 flex-1 ${steps[i + 1].done ? 'bg-brand-300' : 'bg-slate-200'}`} style={{ minHeight: 22 }} />}
                </div>
                <div className="flex flex-1 items-baseline justify-between pb-4">
                  <p className={`text-[12.5px] font-extrabold ${s.done ? 'text-slate-800' : 'text-slate-400'}`}>{s.label}</p>
                  <p className="text-[11px] font-bold text-slate-400">{time(s.at)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <Button variant="secondary" onClick={() => nav(`/ticket/${b.id}`)}><TicketIcon size={16} /> Ticket</Button>
          <a href={`tel:${b.agency.phone}`} className="btn-secondary px-4 py-3.5 text-[13px]"><Phone size={16} /> Agency</a>
          <Button variant="secondary" onClick={share}><Share2 size={16} /> Share</Button>
        </div>
      </div>
    </div>
  );
}
