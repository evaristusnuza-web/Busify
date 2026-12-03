import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ShieldCheck, Smartphone, CheckCircle2, XCircle, Loader2, RefreshCw, Lock, ChevronRight, Ticket } from 'lucide-react';
import { api } from '../lib/api';
import type { Booking, Payment } from '../lib/types';
import { money, time, cityLabel, dayLabel } from '../lib/format';
import { Button, Input, PageHeader, Spinner } from '../components/ui';
import { AgencyBadge } from '../components/brand';
import { useApp } from '../state/app';
import { useToast } from '../state/toast';

type Phase = 'review' | 'pending' | 'success' | 'failed';

export default function Checkout() {
  const { bookingId } = useParams();
  const nav = useNavigate();
  const { meta } = useApp();
  const { toast } = useToast();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [phase, setPhase] = useState<Phase>('review');
  const [operator, setOperator] = useState<'mtn' | 'orange'>('mtn');
  const [phone, setPhone] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [instructions, setInstructions] = useState('');
  const pollRef = useRef<any>(null);

  useEffect(() => {
    api<{ booking: Booking }>(`/bookings/${bookingId}`).then(({ booking: b }) => {
      if (b.status === 'paid' || b.status === 'completed') { nav(`/ticket/${b.id}`, { replace: true }); return; }
      if (b.status === 'cancelled') { toast('This booking was cancelled.', 'error'); nav('/tickets', { replace: true }); return; }
      setBooking(b);
      setPhone((b.contact.phone || '').replace(/^237/, ''));
      if (b.payment?.status === 'PENDING') { setPayment(b.payment); setPhase('pending'); }
    }).catch((e) => { toast(e.message, 'error'); nav('/tickets', { replace: true }); });
    return () => clearInterval(pollRef.current);
  }, [bookingId]);

  // poll payment status while pending
  useEffect(() => {
    if (phase !== 'pending') { clearInterval(pollRef.current); return; }
    pollRef.current = setInterval(async () => {
      try {
        const r = await api<{ payment: Payment; booking_status: string }>(`/bookings/${bookingId}/payment`);
        setPayment(r.payment);
        if (r.payment.status === 'SUCCESSFUL') { setPhase('success'); setTimeout(() => nav(`/ticket/${bookingId}`, { replace: true }), 1900); }
        else if (r.payment.status === 'FAILED') setPhase('failed');
      } catch { /* keep polling */ }
    }, 3000);
    return () => clearInterval(pollRef.current);
  }, [phase, bookingId]);

  if (!booking) return <Spinner className="pt-24" />;
  const t = booking.trip;

  const pay = async () => {
    if (!agree) return toast('Please accept the fare & refund policy.', 'error');
    if (!/^6\d{8}$/.test(phone.replace(/\s/g, ''))) return toast('Enter a valid MoMo number (6XXXXXXXX).', 'error');
    setBusy(true);
    try {
      const r = await api<{ payment: Payment; instructions: string }>(`/bookings/${bookingId}/pay`, { method: 'POST', body: { operator, phone } });
      setPayment(r.payment); setInstructions(r.instructions); setPhase('pending');
    } catch (e: any) { toast(e.message, 'error'); }
    setBusy(false);
  };

  const demoAction = async (action: 'approve' | 'decline') => {
    if (!payment) return;
    try {
      await api(`/payments/${payment.reference}/demo-${action}`, { method: 'POST' });
      const r = await api<{ payment: Payment }>(`/bookings/${bookingId}/payment`);
      setPayment(r.payment);
      if (r.payment.status === 'SUCCESSFUL') { setPhase('success'); setTimeout(() => nav(`/ticket/${bookingId}`, { replace: true }), 1900); }
      else if (r.payment.status === 'FAILED') setPhase('failed');
    } catch (e: any) { toast(e.message, 'error'); }
  };

  /* ── pending / success / failed ── */
  if (phase !== 'review') {
    return (
      <div className="flex min-h-full flex-col">
        <PageHeader title="Campay checkout" subtitle={`${operator === 'mtn' ? 'MTN MoMo' : 'Orange Money'} · secured by Campay`} />
        <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
          {phase === 'pending' && (
            <>
              <div className="relative">
                <span className="absolute inset-0 animate-ping-slow rounded-full bg-brand-200" />
                <div className="relative grid h-24 w-24 place-items-center rounded-full hero-gradient text-white shadow-float">
                  <Smartphone size={38} className="animate-bus-bob" />
                </div>
              </div>
              <h2 className="mt-7 text-[19px] font-extrabold text-slate-800">Approve on your phone</h2>
              <p className="mt-2 max-w-[290px] text-[13px] font-semibold leading-relaxed text-slate-500">{instructions}</p>
              <div className="card mt-6 w-full max-w-[320px] p-4 text-left text-[12.5px] font-bold">
                <div className="flex justify-between text-slate-500"><span>Amount</span><span className="text-slate-800">{money(payment?.amount || booking.total)}</span></div>
                <div className="mt-1.5 flex justify-between text-slate-500"><span>Pay from</span><span className="text-slate-800">+{payment?.phone}</span></div>
                <div className="mt-1.5 flex justify-between text-slate-500"><span>Reference</span><span className="text-slate-800">{payment?.reference}</span></div>
                {payment?.ussd_code && <div className="mt-1.5 flex justify-between text-slate-500"><span>USSD</span><span className="text-slate-800">{payment.ussd_code}</span></div>}
              </div>
              <p className="mt-5 flex items-center gap-2 text-[12px] font-bold text-brand-500"><Loader2 size={14} className="animate-spin" /> Waiting for confirmation…</p>
              {payment?.mode === 'demo' && (
                <div className="mt-6 w-full max-w-[320px] rounded-2xl border border-sky-200 bg-sky-50 p-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-sky-600">Demo mode — no real money moves</p>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => demoAction('approve')} className="btn-primary flex-1 px-3 py-2.5 text-[12px]"><CheckCircle2 size={14} /> I approved</button>
                    <button onClick={() => demoAction('decline')} className="btn-danger flex-1 px-3 py-2.5 text-[12px]"><XCircle size={14} /> Decline</button>
                  </div>
                </div>
              )}
            </>
          )}
          {phase === 'success' && (
            <div className="animate-slide-up">
              <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-emerald-500 text-white shadow-float">
                <CheckCircle2 size={46} />
              </div>
              <h2 className="mt-7 text-[21px] font-extrabold text-slate-800">Payment successful! 🎉</h2>
              <p className="mt-2 text-[13px] font-semibold text-slate-500">Ticket <span className="font-extrabold text-brand-600">{booking.reference}</span> issued.</p>
              <p className="mt-6 flex items-center justify-center gap-2 text-[12px] font-bold text-brand-500"><Ticket size={15} /> Opening your ticket…</p>
            </div>
          )}
          {phase === 'failed' && (
            <div className="animate-slide-up">
              <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-red-100 text-red-500">
                <XCircle size={46} />
              </div>
              <h2 className="mt-7 text-[20px] font-extrabold text-slate-800">Payment not completed</h2>
              <p className="mt-2 max-w-[280px] text-[13px] font-semibold text-slate-500">The prompt was declined or timed out. Your seats are still held — try again.</p>
              <Button className="mt-7" onClick={() => setPhase('review')}><RefreshCw size={16} /> Try again</Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ── review & pay ── */
  return (
    <div className="pb-36">
      <PageHeader title="Review & pay" subtitle={`Booking ${booking.reference}`} />
      <div className="space-y-4 px-5">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <AgencyBadge agency={booking.agency} size={40} verified={booking.agency.verified} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-extrabold text-slate-800">{booking.agency.name}</p>
              <p className="text-[11px] font-bold text-slate-400">{t.bus_no} · {t.bus_type_label}</p>
            </div>
          </div>
          <div className="mt-3 rounded-2xl bg-brand-50/60 p-3.5 texture-dots-blue">
            <p className="text-[14px] font-extrabold text-slate-800">{cityLabel(t.from_city)} → {cityLabel(t.to_city)}</p>
            <p className="mt-0.5 text-[11.5px] font-bold text-slate-500">{dayLabel(t.eff_depart_at)} · departs {time(t.eff_depart_at)} · seats {booking.seats.join(', ')}</p>
            {booking.luggage.length > 0 && <p className="mt-1 text-[11px] font-bold text-brand-600">🏷️ {booking.luggage.length} bag{booking.luggage.length > 1 ? 's' : ''} tagged at check-in</p>}
          </div>
          <div className="mt-3 space-y-1.5 text-[12.5px] font-bold text-slate-500">
            <div className="flex justify-between"><span>{booking.seats.length} × ticket</span><span>{money(booking.amount)}</span></div>
            <div className="flex justify-between"><span>Service fee</span><span>{money(booking.service_fee)}</span></div>
            {booking.luggage_fee > 0 && <div className="flex justify-between"><span>Extra luggage</span><span>{money(booking.luggage_fee)}</span></div>}
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-2 text-[15px] font-extrabold text-slate-800"><span>Total</span><span className="text-brand-600">{money(booking.total)}</span></div>
          </div>
        </div>

        <div className="card p-4">
          <p className="mb-3 text-[13.5px] font-extrabold text-slate-800">Pay with mobile money</p>
          <div className="grid grid-cols-2 gap-2.5">
            <button onClick={() => setOperator('mtn')} className={`rounded-2xl border-2 p-3.5 text-left transition ${operator === 'mtn' ? 'border-brand-500 bg-brand-50' : 'border-slate-100 bg-white'}`}>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#FFCC00] text-[10px] font-black text-black">MTN</span>
              <p className="mt-2 text-[12.5px] font-extrabold text-slate-800">MTN MoMo</p>
              <p className="text-[10px] font-bold text-slate-400">Mobile Money</p>
            </button>
            <button onClick={() => setOperator('orange')} className={`rounded-2xl border-2 p-3.5 text-left transition ${operator === 'orange' ? 'border-brand-500 bg-brand-50' : 'border-slate-100 bg-white'}`}>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#FF7900] text-[10px] font-black text-white">OM</span>
              <p className="mt-2 text-[12.5px] font-extrabold text-slate-800">Orange Money</p>
              <p className="text-[10px] font-bold text-slate-400">Cameroon</p>
            </button>
          </div>
          <div className="mt-3.5">
            <label className="label">Mobile money number</label>
            <div className="flex">
              <span className="grid place-items-center rounded-l-2xl border border-r-0 border-slate-200 bg-slate-50 px-3.5 text-[13px] font-extrabold text-slate-500">+237</span>
              <input className="input !rounded-l-none" type="tel" placeholder="6XX XXX XXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400"><Lock size={12} /> Processed by Campay. You'll receive a USSD prompt to approve — Busify never sees your PIN.</p>
          {meta?.payments_mode === 'demo' && (
            <p className="mt-2 rounded-xl bg-sky-50 px-3 py-2 text-[10.5px] font-bold text-sky-700">Demo mode: payments are simulated. Set CAMPAY_TOKEN in .env to accept real MoMo.</p>
          )}
        </div>

        <label className="card flex items-start gap-3 p-4 text-[12px] font-semibold leading-relaxed text-slate-500">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500" />
          <span>
            I accept the fare and {booking.agency.name}'s refund policy:
            {booking.agency.refund_policy.map((tier, i) => ` ≥${tier.hours}h → ${tier.percent}%${i < booking.agency.refund_policy.length - 1 ? ',' : ''}`)} refund; no refund after departure; 100% if the agency cancels.
          </span>
        </label>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-30 border-t border-slate-100 bg-white/95 p-4 backdrop-blur">
        <Button full loading={busy} onClick={pay}><ShieldCheck size={17} /> Pay {money(booking.total)}</Button>
      </div>
    </div>
  );
}
