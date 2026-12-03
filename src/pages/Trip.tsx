import React, { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronDown, Clock, MapPin, ShieldCheck, Luggage, Info, Timer, Users } from 'lucide-react';
import { api } from '../lib/api';
import type { TripDetail } from '../lib/types';
import { money, time, duration, cityLabel, dayLabel, dateFull } from '../lib/format';
import { Button, PageHeader, Spinner, usePoll, useCountdown } from '../components/ui';
import { AgencyBadge, StatusBadge } from '../components/brand';
import SeatMap from '../components/SeatMap';
import { useApp } from '../state/app';
import { useToast } from '../state/toast';

export default function TripPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const { user } = useApp();
  const { toast } = useToast();
  const [data, setData] = useState<TripDetail | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);
  const wantSeats = loc.state?.wantSeats || 1;

  usePoll(() => {
    api<TripDetail>(`/trips/${id}`).then((d) => {
      setData(d);
      setSelected((sel) => {
        const stillOk = sel.filter((n) => {
          const s = d.seats.find((x) => x.no === n);
          return s && (s.status === 'available' || s.status === 'mine');
        });
        if (stillOk.length !== sel.length) toast('A selected seat was just taken — please reselect.', 'error');
        return stillOk;
      });
      if (d.my_hold && selected.length === 0) setSelected(d.my_hold.seats);
    }).catch((e) => toast(e.message, 'error'));
  }, 8000, [id]);

  const holdLeft = useCountdown(data?.my_hold?.expires_at || null);

  if (!data) return <Spinner className="pt-24" />;
  const { trip: t, seats, layout, from_station, to_station } = data;
  const closed = !['scheduled', 'boarding'].includes(t.status);

  const toggle = (no: number) => {
    if (closed) return;
    setSelected((s) => s.includes(no) ? s.filter((x) => x !== no) : s.length >= 5 ? (toast('Maximum 5 seats per booking.', 'info'), s) : [...s, no]);
  };

  const proceed = async () => {
    if (!user) { nav('/login', { state: { from: `/trip/${id}` } }); return; }
    if (!selected.length) return;
    setBusy(true);
    try {
      const hold = await api<{ hold_id: string; seats: number[]; expires_at: number }>(`/trips/${id}/hold`, { method: 'POST', body: { seats: selected } });
      sessionStorage.setItem(`busify_hold_${id}`, JSON.stringify(hold));
      nav(`/book/${id}/passengers`);
    } catch (e: any) { toast(e.message, 'error'); }
    setBusy(false);
  };

  return (
    <div className="pb-32">
      <div className="hero-gradient texture-dots rounded-b-[30px] pb-5 text-white">
        <PageHeader dark title={`${cityLabel(t.from_city)} → ${cityLabel(t.to_city)}`} subtitle={`${dayLabel(t.eff_depart_at)} · ${t.bus_no}`} />
        <div className="px-5">
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3.5 backdrop-blur">
            <AgencyBadge agency={t.agency} size={40} verified={t.agency.verified} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-extrabold">{t.agency.name}</p>
              <p className="text-[11px] font-bold text-white/60">{t.bus_type_label} · {layout.perks}</p>
            </div>
            <StatusBadge status={t.status} delay={t.delay_min} size="xs" />
          </div>
        </div>
      </div>

      <div className="space-y-4 px-5 pt-4">
        {/* journey summary */}
        <div className="card p-4">
          <p className="text-[11px] font-bold text-slate-400">{dateFull(t.eff_depart_at)}</p>
          <div className="mt-2.5 flex items-start gap-3">
            <div className="flex flex-col items-center pt-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-brand-500 bg-white" />
              <span className="my-0.5 h-9 w-0.5 rounded bg-brand-100" />
              <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
            </div>
            <div className="flex-1 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-[14px] font-extrabold text-slate-800">{time(t.eff_depart_at)} · {cityLabel(t.from_city)}</p>
                  <p className="text-[11px] font-semibold text-slate-400">{from_station?.name || 'Main park'} · {t.platform}</p>
                </div>
                {t.delay_min > 0 && <span className="chip bg-amber-50 text-amber-600">+{t.delay_min} min delay</span>}
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-[14px] font-extrabold text-slate-800">{time(t.eff_arrive_at)} · {cityLabel(t.to_city)}</p>
                  <p className="text-[11px] font-semibold text-slate-400">{to_station?.name || 'Main park'}</p>
                </div>
                <span className="chip bg-brand-50 text-brand-600"><Clock size={10} /> {duration(t.duration_min)}</span>
              </div>
            </div>
          </div>
          {t.delay_min > 0 && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-700">
              ⏱ Updated departure: original {time(t.depart_at)} → now {time(t.eff_depart_at)}. We'll notify you of any change.
            </p>
          )}
        </div>

        {closed && (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[12.5px] font-bold text-red-600">
            This bus has {t.status === 'cancelled' ? 'been cancelled' : 'already departed'}. Booking is closed — search for the next departure.
          </div>
        )}

        {/* seat map */}
        <div className="card p-4">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-[15px] font-extrabold text-slate-800">Choose your seats</h2>
            <span className="chip bg-brand-50 text-brand-600"><Users size={11} /> {t.seats_left} free</span>
          </div>
          <p className="mb-4 text-[11px] font-semibold text-slate-400">
            Live availability — held & booked seats update automatically. {wantSeats > 1 && <span className="font-extrabold text-brand-500">You wanted {wantSeats} seats.</span>}
          </p>
          {data.my_hold && holdLeft > 0 && (
            <p className="mb-3 flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-700">
              <Timer size={13} /> Your previous hold expires in {Math.ceil(holdLeft / 60000)} min — continue to keep these seats.
            </p>
          )}
          <SeatMap layout={layout} seats={seats} selected={selected} onToggle={toggle} />
        </div>

        {/* policies */}
        <div className="card overflow-hidden">
          <button onClick={() => setShowPolicy(!showPolicy)} className="flex w-full items-center gap-2.5 p-4 text-left">
            <ShieldCheck size={17} className="text-emerald-500" />
            <span className="flex-1 text-[13px] font-extrabold text-slate-700">Refund & luggage policy</span>
            <ChevronDown size={16} className={`text-slate-400 transition ${showPolicy ? 'rotate-180' : ''}`} />
          </button>
          {showPolicy && (
            <div className="space-y-2 border-t border-dashed border-slate-100 p-4 pt-3">
              {t.agency.refund_policy.map((tier, i) => (
                <div key={i} className="flex justify-between text-[12px] font-bold">
                  <span className="text-slate-500">Cancel ≥ {tier.hours}h before departure</span>
                  <span className="text-emerald-600">{tier.percent}% refund</span>
                </div>
              ))}
              <div className="flex justify-between text-[12px] font-bold">
                <span className="text-slate-500">Agency cancels the trip</span><span className="text-emerald-600">100% refund</span>
              </div>
              <p className="flex items-start gap-1.5 pt-1 text-[11px] font-semibold text-slate-400"><Luggage size={13} className="mt-0.5 shrink-0" /> {t.agency.luggage_policy}</p>
            </div>
          )}
        </div>
      </div>

      {/* bottom bar */}
      <div className="absolute inset-x-0 bottom-0 z-30 border-t border-slate-100 bg-white/95 p-4 backdrop-blur">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <p className="text-[11px] font-bold text-slate-400">{selected.length ? `Seat${selected.length > 1 ? 's' : ''} ${selected.sort((a, b) => a - b).join(', ')}` : 'No seat selected'}</p>
            <p className="text-[18px] font-extrabold text-brand-600">{money(t.price * Math.max(1, selected.length))}</p>
          </div>
          <Button className="flex-1" disabled={!selected.length || closed} loading={busy} onClick={proceed}>
            Continue {selected.length > 0 && `(${selected.length})`}
          </Button>
        </div>
        {!user && selected.length > 0 && <p className="mt-1.5 text-center text-[10.5px] font-bold text-slate-400">You'll sign in on the next step.</p>}
      </div>
    </div>
  );
}
