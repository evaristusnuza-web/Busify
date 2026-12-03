import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, SlidersHorizontal, Bus, SearchX, Check } from 'lucide-react';
import { api } from '../lib/api';
import type { Agency, Trip } from '../lib/types';
import { dayLabel, toDateInput, cityLabel, dateShort } from '../lib/format';
import { Spinner, EmptyState, Sheet, usePoll } from '../components/ui';
import TripCard from '../components/TripCard';
import { useEffect } from 'react';

const TYPES = [
  { id: '', label: 'All buses' },
  { id: 'vip', label: 'VIP 2+1' },
  { id: 'express', label: 'Express' },
  { id: 'classic', label: 'Classic' },
];
const SORTS = [
  { id: '', label: 'Earliest departure' },
  { id: 'price_asc', label: 'Lowest price' },
  { id: 'price_desc', label: 'Highest price' },
  { id: 'duration', label: 'Shortest trip' },
  { id: 'rating', label: 'Best rated' },
];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const from = params.get('from') || 'Douala';
  const to = params.get('to') || 'Yaounde';
  const date = params.get('date') || toDateInput(Date.now());
  const seats = Number(params.get('seats') || 1);
  const [type, setType] = useState('');
  const [sort, setSort] = useState('');
  const [agency, setAgency] = useState<Agency | null>(null);
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [agencies, setAgencies] = useState<Agency[]>([]);

  const days = useMemo(() => {
    const out: string[] = [];
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (let i = 0; i < 7; i++) out.push(toDateInput(today.getTime() + i * 86400000));
    return out;
  }, []);

  useEffect(() => {
    api<{ agencies: Agency[] }>(`/agencies?city=`).then((r) => setAgencies(r.agencies)).catch(() => {});
  }, []);

  usePoll(() => {
    const q = new URLSearchParams({ from, to, date });
    if (type) q.set('type', type);
    if (sort) q.set('sort', sort);
    if (agency) q.set('agency', agency.id);
    api<{ trips: Trip[] }>(`/trips?${q}`).then((r) => setTrips(r.trips)).catch(() => setTrips([]));
  }, 20000, [from, to, date, type, sort, agency?.id]);

  const setParam = (k: string, v: string) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p, { replace: true }); };
  const routeAgencies = agencies.filter((a) => a.cities?.includes(from) && a.cities?.includes(to));

  return (
    <div className="pb-10">
      <div className="hero-gradient texture-dots sticky top-0 z-20 rounded-b-[28px] px-5 pb-4 pt-4 text-white shadow-float">
        <div className="flex items-center gap-3">
          <button onClick={() => nav(-1)} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/15"><ArrowLeft size={19} /></button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[16px] font-extrabold">{cityLabel(from)} → {cityLabel(to)}</h1>
            <p className="text-[11px] font-bold text-white/60">{dateShort(new Date(date + 'T12:00:00').getTime())} · {seats} seat{seats > 1 ? 's' : ''} {trips ? `· ${trips.length} buses` : ''}</p>
          </div>
          <button onClick={() => setFiltersOpen(true)} className="relative grid h-10 w-10 place-items-center rounded-2xl bg-white/15">
            <SlidersHorizontal size={17} />
            {(type || sort || agency) && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-brand-800 bg-sky-400" />}
          </button>
        </div>
        {/* date strip */}
        <div className="scrollbar-hide -mx-1 mt-4 flex gap-2 overflow-x-auto px-1">
          {days.map((d) => {
            const ts = new Date(d + 'T12:00:00').getTime();
            const active = d === date;
            return (
              <button key={d} onClick={() => setParam('date', d)}
                className={`flex w-[62px] shrink-0 flex-col items-center rounded-2xl py-2.5 transition ${active ? 'bg-white text-brand-700 shadow-float' : 'bg-white/10 text-white/75'}`}>
                <span className="text-[9.5px] font-extrabold uppercase tracking-wide">{dayLabel(ts).split(',')[0]}</span>
                <span className="text-[16px] font-extrabold">{new Date(ts).getDate()}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* type chips */}
      <div className="scrollbar-hide mt-4 flex gap-2 overflow-x-auto px-5">
        {TYPES.map((t) => (
          <button key={t.id} onClick={() => setType(t.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-[12px] font-extrabold transition ${type === t.id ? 'bg-brand-500 text-white shadow-float' : 'bg-white text-slate-500 shadow-card'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3 px-5">
        {trips === null ? <Spinner /> : trips.length === 0 ? (
          <EmptyState icon={<SearchX size={28} />} title="No buses on this day"
            text={`No ${type ? TYPES.find((t) => t.id === type)?.label + ' ' : ''}departures ${agency ? `by ${agency.name} ` : ''}from ${cityLabel(from)} to ${cityLabel(to)}. Try another date or clear filters.`}
            action="Clear filters" onAction={() => { setType(''); setSort(''); setAgency(null); }} />
        ) : (
          trips.map((t) => <TripCard key={t.id} trip={t} onClick={() => nav(`/trip/${t.id}`, { state: { wantSeats: seats } })} />)
        )}
      </div>

      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Sort & filter">
        <div className="space-y-5">
          <div>
            <p className="label">Sort by</p>
            <div className="space-y-1.5">
              {SORTS.map((s) => (
                <button key={s.id} onClick={() => setSort(s.id)} className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-[13.5px] font-bold ${sort === s.id ? 'bg-brand-50 text-brand-600' : 'bg-slate-50 text-slate-600'}`}>
                  {s.label} {sort === s.id && <Check size={16} />}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Agency on this route</p>
            <div className="space-y-1.5">
              <button onClick={() => setAgency(null)} className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-[13.5px] font-bold ${!agency ? 'bg-brand-50 text-brand-600' : 'bg-slate-50 text-slate-600'}`}>
                All agencies {!agency && <Check size={16} />}
              </button>
              {routeAgencies.map((a) => (
                <button key={a.id} onClick={() => setAgency(a)} className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-[13.5px] font-bold ${agency?.id === a.id ? 'bg-brand-50 text-brand-600' : 'bg-slate-50 text-slate-600'}`}>
                  {a.name} {agency?.id === a.id && <Check size={16} />}
                </button>
              ))}
            </div>
          </div>
          <button onClick={() => setFiltersOpen(false)} className="btn-primary w-full px-5 py-3.5 text-[14px]">Show results</button>
        </div>
      </Sheet>
    </div>
  );
}
