import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Navigation, Phone, MessageCircle, Printer, XCircle, Luggage, MapPin, ShieldCheck, Send, AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';
import type { Booking } from '../lib/types';
import { money, time, dateFull, cityLabel } from '../lib/format';
import { Button, PageHeader, Spinner, Sheet, usePoll } from '../components/ui';
import { AgencyBadge, BookingStatusChip, StatusBadge, Logo } from '../components/brand';
import { useToast } from '../state/toast';

function Barcode({ seed }: { seed: string }) {
  const bars: number[] = [];
  for (let i = 0; i < seed.length; i++) {
    const c = seed.charCodeAt(i);
    bars.push(1 + (c % 3), 1 + ((c >> 2) % 3), 1 + ((c >> 4) % 2));
  }
  let x = 0;
  return (
    <svg viewBox={`0 0 ${bars.reduce((a, b) => a + b + 1.4, 0)} 26`} className="h-9 w-full">
      {bars.map((w, i) => {
        const el = <rect key={i} x={x} y={0} width={w} height={26} fill="#0A2149" />;
        x += w + 1.4;
        return el;
      })}
    </svg>
  );
}

const BAG_STATUS: Record<string, [string, string]> = {
  checked_in: ['Checked in', 'bg-brand-50 text-brand-600'],
  loaded: ['In the hold', 'bg-sky-50 text-sky-600'],
  delivered: ['Delivered ✓', 'bg-emerald-50 text-emerald-600'],
};

export default function TicketPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { toast } = useToast();
  const [b, setB] = useState<Booking | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [quote, setQuote] = useState<{ percent: number; amount: number; reason: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [reply, setReply] = useState<string | null>(null);

  usePoll(() => {
    api<{ booking: Booking }>(`/bookings/${id}`).then((r) => setB(r.booking)).catch((e) => toast(e.message, 'error'));
  }, 8000, [id]);

  if (!b) return <Spinner className="pt-24" />;
  const t = b.trip;
  const active = b.status === 'paid' && ['scheduled', 'boarding', 'in_transit'].includes(t.status);
  const cancellable = ['paid', 'pending_payment'].includes(b.status) && ['scheduled', 'boarding'].includes(t.status);

  const openCancel = async () => {
    setCancelOpen(true);
    try { const r = await api<{ quote: any }>(`/bookings/${id}/refund-quote`); setQuote(r.quote); }
    catch (e: any) { toast(e.message, 'error'); }
  };
  const cancel = async () => {
    setBusy(true);
    try {
      await api(`/bookings/${id}/cancel`, { method: 'POST' });
      toast(quote && quote.amount > 0 ? `Cancelled — ${money(quote.amount)} refund on its way.` : 'Booking cancelled.', 'success');
      setCancelOpen(false);
    } catch (e: any) { toast(e.message, 'error'); }
    setBusy(false);
  };
  const sendMsg = async () => {
    if (!msg.trim()) return;
    try { const r = await api<{ reply: string }>(`/agencies/${b.agency.id}/messages`, { method: 'POST', body: { body: msg } }); setReply(r.reply); setMsg(''); }
    catch (e: any) { toast(e.message, 'error'); }
  };

  return (
    <div className="pb-10">
      <div className="no-print">
        <PageHeader title="Ticket details" subtitle={b.reference} right={<BookingStatusChip status={b.status} refundStatus={b.refund_status} />} />
      </div>

      {t.status === 'cancelled' && (
        <div className="mx-5 mb-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-[12px] font-bold text-red-600">
          <AlertTriangle size={14} className="mr-1 inline" /> The agency cancelled this trip{b.refund_amount ? ` — ${money(b.refund_amount)} refund ${b.refund_status}` : ''}.
        </div>
      )}

      {/* ── the ticket ── */}
      <div className="px-5">
        <div id="ticket-print" className="card overflow-hidden">
          <div className="hero-gradient texture-dots relative p-5 text-white">
            <div className="texture-waves absolute inset-0" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="grid h-9 w-9 place-items-center rounded-xl bg-white"><Logo size={26} /></div>
                  <div>
                    <p className="text-[13px] font-extrabold">Busify e-ticket</p>
                    <p className="text-[9.5px] font-bold tracking-widest text-white/50 uppercase">Board with this QR</p>
                  </div>
                </div>
                <StatusBadge status={t.status} delay={t.delay_min} size="xs" />
              </div>
              <div className="mt-5 flex items-center justify-between">
                <div>
                  <p className="text-[24px] font-extrabold leading-none">{cityLabel(t.from_city)}</p>
                  <p className="mt-1 text-[10.5px] font-bold text-white/60">{b.from_station?.name || 'Main park'}</p>
                </div>
                <div className="px-2 text-center">
                  <Navigation size={18} className="mx-auto rotate-90 text-sky-300" />
                  <p className="mt-1 text-[9px] font-bold text-white/50">{t.distance_km} km</p>
                </div>
                <div className="text-right">
                  <p className="text-[24px] font-extrabold leading-none">{cityLabel(t.to_city)}</p>
                  <p className="mt-1 text-[10.5px] font-bold text-white/60">{b.to_station?.name || 'Main park'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="ticket-notch border-t-2 border-dashed border-slate-200" />

          <div className="p-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                ['Date', dateFull(t.eff_depart_at).split(',').slice(0, 2).join(',')],
                ['Departs', time(t.eff_depart_at) + (t.delay_min > 0 ? ` (+${t.delay_min}m)` : '')],
                ['Arrives', time(t.eff_arrive_at)],
                ['Bus', t.bus_no],
                ['Bay', t.platform.replace('Bay ', '')],
                ['Seats', b.seats.join(', ')],
              ].map(([l, v]) => (
                <div key={l as string} className="rounded-2xl bg-slate-50 px-2 py-2.5">
                  <p className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400">{l}</p>
                  <p className="mt-0.5 truncate text-[12px] font-extrabold text-slate-800">{v}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="rounded-2xl border-2 border-brand-100 p-2.5">
                <QRCodeSVG value={`BUSIFY|${b.reference}|${t.from_city}-${t.to_city}|${new Date(t.eff_depart_at).toISOString()}|SEATS:${b.seats.join('.')}`} size={104} fgColor="#0A2149" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Booking reference</p>
                <p className="text-[19px] font-extrabold tracking-wide text-brand-700">{b.reference}</p>
                <p className="mt-1 text-[11px] font-bold text-slate-400">{b.agency.name}</p>
                <p className="text-[11px] font-bold text-slate-400">{b.payment_method || 'Unpaid'} · {money(b.total)}</p>
                {b.payment && <p className="text-[9.5px] font-bold text-slate-300">Campay ref {b.payment.reference}{b.payment.mode === 'demo' ? ' (demo)' : ''}</p>}
              </div>
            </div>
            <div className="mt-3"><Barcode seed={b.reference} /></div>

            <div className="mt-4 border-t border-dashed border-slate-200 pt-3.5">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-widest text-slate-400">Passengers</p>
              {b.passengers.map((p) => (
                <div key={p.seat} className="flex items-center justify-between py-1 text-[12.5px] font-bold">
                  <span className="text-slate-700">{p.name}</span>
                  <span className="chip bg-brand-50 text-brand-600">Seat {p.seat}</span>
                </div>
              ))}
            </div>

            {b.luggage.length > 0 && (
              <div className="mt-3 border-t border-dashed border-slate-200 pt-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-slate-400"><Luggage size={13} /> Luggage tags — keep to claim</p>
                {b.luggage.map((l) => {
                  const [label, cls] = BAG_STATUS[l.status] || [l.status, 'bg-slate-100 text-slate-500'];
                  return (
                    <div key={l.tag} className="mb-1.5 flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2">
                      <span className="text-[15px]">🏷️</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-extrabold text-slate-700">{l.description} · {l.weight} kg</p>
                        <p className="font-mono text-[10.5px] font-bold tracking-wider text-brand-600">{l.tag}</p>
                      </div>
                      <span className={`chip ${cls}`}>{label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {b.refund_status && (
              <div className="mt-3 rounded-xl bg-sky-50 px-3.5 py-2.5 text-[11.5px] font-bold text-sky-700">
                Refund {b.refund_status}: {money(b.refund_amount || 0)} {b.refund_ref ? `· ref ${b.refund_ref}` : ''}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── actions ── */}
      <div className="no-print mt-4 space-y-2.5 px-5">
        {active && (
          <Button full onClick={() => nav(`/tracking/${b.id}`)}><Navigation size={17} /> Track this bus live</Button>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" onClick={() => setContactOpen(true)}><Phone size={16} /> Contact agency</Button>
          <Button variant="secondary" onClick={() => window.print()}><Printer size={16} /> Save / print</Button>
        </div>
        {cancellable && (
          <Button variant="danger" full onClick={openCancel}><XCircle size={16} /> Cancel booking</Button>
        )}
        <p className="pt-1 text-center text-[10.5px] font-semibold leading-relaxed text-slate-400">
          Arrive 30 min before departure with your ID. The QR code is scanned at boarding — screenshots work offline.
        </p>
      </div>

      {/* contact sheet */}
      <Sheet open={contactOpen} onClose={() => { setContactOpen(false); setReply(null); }} title={b.agency.name}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <a href={`tel:${b.agency.phone}`} className="btn-secondary px-4 py-3 text-[12.5px]"><Phone size={15} /> Call</a>
            <a href={`https://wa.me/${b.agency.whatsapp}`} target="_blank" rel="noreferrer" className="btn-secondary px-4 py-3 text-[12.5px]"><MessageCircle size={15} /> WhatsApp</a>
          </div>
          {reply && <div className="rounded-2xl rounded-tl-md bg-brand-50 px-4 py-3 text-[12.5px] font-semibold leading-relaxed text-brand-800">{reply}</div>}
          <textarea className="input min-h-[80px] resize-none" placeholder="Message about this trip…" value={msg} onChange={(e) => setMsg(e.target.value)} />
          <Button full onClick={sendMsg}><Send size={15} /> Send</Button>
        </div>
      </Sheet>

      {/* cancel sheet */}
      <Sheet open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this booking?">
        <div className="space-y-4">
          {quote ? (
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-[12px] font-bold text-slate-500">{quote.reason}</p>
              <div className="mt-3 flex items-end justify-between">
                <span className="text-[12.5px] font-bold text-slate-500">You get back</span>
                <span className="text-[22px] font-extrabold text-emerald-600">{money(quote.amount)}</span>
              </div>
              <div className="mt-1 flex justify-between text-[11px] font-bold text-slate-400">
                <span>Paid {money(b.total)}</span><span>{quote.percent}% refund</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${quote.percent}%` }} />
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-[10.5px] font-semibold text-slate-400"><ShieldCheck size={13} className="mt-0.5 shrink-0" /> Refunds are sent to your mobile money number via Campay, usually within minutes.</p>
            </div>
          ) : <Spinner />}
          <div className="flex gap-2.5">
            <Button variant="secondary" className="flex-1" onClick={() => setCancelOpen(false)}>Keep ticket</Button>
            <Button variant="danger" className="flex-1" loading={busy} onClick={cancel}>Cancel booking</Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
