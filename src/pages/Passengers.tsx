import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { User, Phone, Mail, Luggage, Plus, Trash2, Timer, IdCard, Info } from 'lucide-react';
import { api } from '../lib/api';
import type { TripDetail } from '../lib/types';
import { money, time, cityLabel, dayLabel, countdown } from '../lib/format';
import { Button, Input, PageHeader, Spinner, useCountdown } from '../components/ui';
import { AgencyBadge } from '../components/brand';
import { useApp } from '../state/app';
import { useToast } from '../state/toast';

interface Bag { description: string; weight: string }

export default function Passengers() {
  const { tripId } = useParams();
  const nav = useNavigate();
  const { user } = useApp();
  const { toast } = useToast();
  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [hold, setHold] = useState<{ hold_id: string; seats: number[]; expires_at: number } | null>(null);
  const [passengers, setPassengers] = useState<{ name: string; id_number: string }[]>([]);
  const [contact, setContact] = useState({ name: '', phone: '', email: '' });
  const [bags, setBags] = useState<Bag[]>([]);
  const [busy, setBusy] = useState(false);
  const left = useCountdown(hold?.expires_at || null);

  useEffect(() => {
    const raw = sessionStorage.getItem(`busify_hold_${tripId}`);
    if (!raw) { toast('Select your seats first.', 'info'); nav(`/trip/${tripId}`, { replace: true }); return; }
    const h = JSON.parse(raw);
    if (h.expires_at < Date.now()) { toast('Your seat hold expired — pick seats again.', 'error'); nav(`/trip/${tripId}`, { replace: true }); return; }
    setHold(h);
    setPassengers(h.seats.map((_: any, i: number) => ({ name: i === 0 ? user?.name || '' : '', id_number: '' })));
    setContact({ name: user?.name || '', phone: (user?.phone || '').replace(/^(\+?237)/, ''), email: user?.email || '' });
    api<TripDetail>(`/trips/${tripId}`).then(setTrip).catch(() => {});
  }, [tripId]);

  useEffect(() => {
    if (hold && left <= 0) { toast('Seat hold expired — please reselect.', 'error'); nav(`/trip/${tripId}`, { replace: true }); }
  }, [left]);

  if (!trip || !hold) return <Spinner className="pt-24" />;
  const t = trip.trip;
  const serviceFee = 100 * hold.seats.length;
  const luggageFee = Math.max(0, bags.length - 2) * 500;
  const total = t.price * hold.seats.length + serviceFee + luggageFee;

  const submit = async () => {
    for (const p of passengers) if (!p.name.trim()) return toast('Enter every passenger\'s full name.', 'error');
    if (!/^6\d{8}$/.test(contact.phone.replace(/\s/g, ''))) return toast('Enter a valid Cameroon phone (6XXXXXXXX).', 'error');
    for (const b of bags) {
      if (!b.description.trim()) return toast('Describe each luggage item.', 'error');
      if (!(Number(b.weight) > 0 && Number(b.weight) <= 40)) return toast('Bag weight must be 1–40 kg.', 'error');
    }
    setBusy(true);
    try {
      const r = await api<{ booking: any }>('/bookings', {
        method: 'POST',
        body: {
          trip_id: tripId, hold_id: hold.hold_id,
          passengers: hold.seats.map((s, i) => ({ seat: s, name: passengers[i].name, id_number: passengers[i].id_number })),
          contact: { name: contact.name, phone: contact.phone, email: contact.email },
          luggage: bags.map((b) => ({ description: b.description, weight: Number(b.weight) })),
        },
      });
      sessionStorage.removeItem(`busify_hold_${tripId}`);
      nav(`/checkout/${r.booking.id}`, { replace: true });
    } catch (e: any) {
      toast(e.message, 'error');
      if (/hold expired/i.test(e.message)) nav(`/trip/${tripId}`, { replace: true });
    }
    setBusy(false);
  };

  return (
    <div className="pb-32">
      <PageHeader title="Passenger details" subtitle={`${cityLabel(t.from_city)} → ${cityLabel(t.to_city)} · ${dayLabel(t.eff_depart_at)} ${time(t.eff_depart_at)}`} />

      <div className="space-y-4 px-5">
        <div className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-[12.5px] font-extrabold ${left < 120000 ? 'border-red-200 bg-red-50 text-red-600' : 'border-amber-200 bg-amber-50 text-amber-700'}`}>
          <Timer size={17} />
          Seats {hold.seats.join(', ')} held for you — {countdown(left)} left
          <div className="ml-auto h-1.5 w-16 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-current transition-all" style={{ width: `${(left / 600000) * 100}%` }} />
          </div>
        </div>

        {hold.seats.map((seat, i) => (
          <div key={seat} className="card p-4">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 text-[13px] font-extrabold text-white">{seat}</span>
              <div>
                <p className="text-[13.5px] font-extrabold text-slate-800">Passenger {i + 1}</p>
                <p className="text-[10.5px] font-bold text-slate-400">Seat {seat} · {t.bus_type_label}</p>
              </div>
            </div>
            <div className="space-y-3">
              <Input label="Full name (as on ID)" placeholder="e.g. Caleb Ndifor" icon={<User size={16} />} value={passengers[i].name}
                onChange={(e: any) => setPassengers(passengers.map((p, j) => j === i ? { ...p, name: e.target.value } : p))} />
              <Input label="National ID / passport (optional)" placeholder="ID number" icon={<IdCard size={16} />} value={passengers[i].id_number}
                onChange={(e: any) => setPassengers(passengers.map((p, j) => j === i ? { ...p, id_number: e.target.value } : p))} />
            </div>
          </div>
        ))}

        <div className="card p-4">
          <p className="mb-3 text-[13.5px] font-extrabold text-slate-800">Contact information</p>
          <div className="space-y-3">
            <Input label="Contact name" icon={<User size={16} />} value={contact.name} onChange={(e: any) => setContact({ ...contact, name: e.target.value })} />
            <Input label="Phone (MoMo reachable)" type="tel" placeholder="6XX XXX XXX" icon={<Phone size={16} />} value={contact.phone} onChange={(e: any) => setContact({ ...contact, phone: e.target.value })} />
            <Input label="Email" type="email" icon={<Mail size={16} />} value={contact.email} onChange={(e: any) => setContact({ ...contact, email: e.target.value })} />
          </div>
          <p className="mt-2.5 flex items-start gap-1.5 text-[10.5px] font-semibold text-slate-400"><Info size={12} className="mt-0.5 shrink-0" /> Tickets, departure updates and refund notifications go to this contact.</p>
        </div>

        <div className="card p-4">
          <div className="mb-1 flex items-center justify-between">
            <p className="flex items-center gap-2 text-[13.5px] font-extrabold text-slate-800"><Luggage size={16} className="text-brand-500" /> Luggage</p>
            <span className="chip bg-brand-50 text-brand-600">2 bags free</span>
          </div>
          <p className="mb-3 text-[10.5px] font-semibold text-slate-400">Each bag gets a scannable tag on your ticket — extra bags 500 FCFA each (max 4).</p>
          <div className="space-y-3">
            {bags.map((b, i) => (
              <div key={i} className="rounded-2xl bg-slate-50 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-slate-500">🏷️ Bag {i + 1} {i >= 2 && <span className="text-amber-600">· +500 FCFA</span>}</span>
                  <button onClick={() => setBags(bags.filter((_, j) => j !== i))} className="text-red-400"><Trash2 size={15} /></button>
                </div>
                <div className="flex gap-2">
                  <Input className="flex-1" placeholder="e.g. Blue suitcase" value={b.description} onChange={(e: any) => setBags(bags.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} />
                  <Input className="w-[86px]" type="number" placeholder="kg" min={1} max={40} value={b.weight} onChange={(e: any) => setBags(bags.map((x, j) => j === i ? { ...x, weight: e.target.value } : x))} />
                </div>
              </div>
            ))}
            {bags.length < 4 && (
              <button onClick={() => setBags([...bags, { description: '', weight: '' }])} className="btn-secondary w-full px-4 py-3 text-[12.5px]"><Plus size={15} /> Add a bag</button>
            )}
          </div>
        </div>

        <div className="card p-4 text-[12.5px] font-bold">
          <div className="flex justify-between text-slate-500"><span>{hold.seats.length} × ticket</span><span>{money(t.price * hold.seats.length)}</span></div>
          <div className="mt-1.5 flex justify-between text-slate-500"><span>Service fee</span><span>{money(serviceFee)}</span></div>
          {luggageFee > 0 && <div className="mt-1.5 flex justify-between text-slate-500"><span>Extra luggage</span><span>{money(luggageFee)}</span></div>}
          <div className="mt-2.5 flex justify-between border-t border-dashed border-slate-200 pt-2.5 text-[14px] font-extrabold text-slate-800"><span>Total</span><span className="text-brand-600">{money(total)}</span></div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-30 border-t border-slate-100 bg-white/95 p-4 backdrop-blur">
        <Button full loading={busy} onClick={submit}>Continue to payment · {money(total)}</Button>
      </div>
    </div>
  );
}
