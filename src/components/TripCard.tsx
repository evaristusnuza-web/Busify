import React from 'react';
import { Bus, ChevronRight, Star, Users } from 'lucide-react';
import type { Trip } from '../lib/types';
import { money, time, duration, cityLabel, dayLabel } from '../lib/format';
import { AgencyBadge, StatusBadge } from './brand';

export default function TripCard({ trip, onClick, compact = false }: { trip: Trip; onClick?: () => void; compact?: boolean }) {
  const delayed = trip.delay_min > 0 && ['scheduled', 'boarding'].includes(trip.status);
  const lowSeats = trip.seats_left <= 10;
  return (
    <button onClick={onClick} className="card w-full p-4 text-left transition hover:shadow-float active:scale-[.99]">
      <div className="flex items-center gap-3">
        <AgencyBadge agency={trip.agency} size={compact ? 36 : 42} verified={trip.agency.verified} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-extrabold text-slate-800">{trip.agency.name}</p>
          <p className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
            <Star size={11} className="fill-amber-400 text-amber-400" /> {trip.agency.rating.toFixed(1)}
            <span className="mx-0.5">·</span> {trip.bus_type_label}
          </p>
        </div>
        <StatusBadge status={trip.status} delay={trip.delay_min} size="xs" />
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        <div className="w-[74px]">
          {delayed && <p className="text-[10px] font-bold text-slate-300 line-through">{time(trip.depart_at)}</p>}
          <p className={`text-lg font-extrabold leading-tight ${delayed ? 'text-amber-600' : 'text-slate-800'}`}>{time(trip.eff_depart_at)}</p>
          <p className="truncate text-[11px] font-bold text-slate-400">{cityLabel(trip.from_city)}</p>
        </div>
        <div className="flex flex-1 flex-col items-center px-1">
          <p className="text-[10px] font-bold text-slate-400">{duration(trip.duration_min)}</p>
          <div className="relative my-1 h-[2px] w-full rounded bg-brand-100">
            <span className="absolute -left-1 -top-[3px] h-2 w-2 rounded-full border-2 border-brand-400 bg-white" />
            <Bus size={13} className="absolute left-1/2 -top-[6px] -translate-x-1/2 text-brand-500" />
            <span className="absolute -right-1 -top-[3px] h-2 w-2 rounded-full bg-brand-500" />
          </div>
          <p className="text-[10px] font-bold text-slate-300">{trip.distance_km} km</p>
        </div>
        <div className="w-[74px] text-right">
          <p className="text-lg font-extrabold leading-tight text-slate-800">{time(trip.eff_arrive_at)}</p>
          <p className="truncate text-[11px] font-bold text-slate-400">{cityLabel(trip.to_city)}</p>
        </div>
      </div>

      {!compact && <div className="my-3 border-t border-dashed border-slate-100" />}

      <div className={`flex items-center justify-between ${compact ? 'mt-3' : ''}`}>
        <div>
          <span className="text-[17px] font-extrabold text-brand-600">{money(trip.price)}</span>
          <span className="text-[11px] font-bold text-slate-400"> /seat</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`chip ${lowSeats ? 'bg-amber-50 text-amber-600' : 'bg-brand-50 text-brand-600'}`}>
            <Users size={11} /> {trip.seats_left} left
          </span>
          {!compact && (
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-500 text-white">
              <ChevronRight size={16} />
            </span>
          )}
        </div>
      </div>
      {compact && <p className="mt-2 text-[10px] font-bold text-slate-300">{dayLabel(trip.eff_depart_at)} · {trip.bus_no} · {trip.platform}</p>}
    </button>
  );
}
