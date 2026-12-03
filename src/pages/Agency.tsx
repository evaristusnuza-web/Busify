import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Star, Phone, MessageCircle, Mail, MapPin, ShieldCheck, Luggage, Snowflake, Usb, Wifi, Armchair, Tv, Coffee, Bath, Check, Navigation, Send, BadgeCheck, Clock } from 'lucide-react';
import { api } from '../lib/api';
import type { Agency, AgencyRoute, Station, Trip } from '../lib/types';
import { money, cityLabel, duration, time, dayLabel } from '../lib/format';
import { Button, Spinner, Sheet, usePoll } from '../components/ui';
import { AgencyBadge, StatusBadge } from '../components/brand';
import TripCard from '../components/TripCard';
import { useApp } from '../state/app';
import { useToast } from '../state/toast';

const AMENITY_ICONS: Record<string, any> = {
  'Air conditioning': Snowflake, 'USB charging': Usb, 'Free WiFi': Wifi, 'Reclining seats': Armchair,
  'Extra legroom': Armchair, 'Onboard TV': Tv, 'Snacks': Coffee, 'Onboard toilet': Bath,
};

export default function AgencyPage() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { user } = useApp();
  const { toast } = useToast();
  const [data, setData] = useState<{ agency: Agency; stations: Station[]; routes: AgencyRoute[]; next_trips: Trip[] } | null>(null);
  const [tab, setTab] = useState<'routes' | 'timetable' | 'about'>('routes');
  const [contactOpen, setContactOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [reply, setReply] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api(`/agencies/${slug}`).then(setData).catch((e) => toast(e.message, 'error'));
  }, [slug]);
  usePoll(() => { if (data) api(`/agencies/${slug}`).then(setData).catch(() => {}); }, 30000, [slug, !!data]);

  if (!data) return <Spinner className="pt-24" />;
  const { agency: a, stations, routes, next_trips } = data;

  const sendMsg = async () => {
    if (!user) { nav('/login', { state: { from: `/agencies/${slug}` } }); return; }
    if (!msg.trim()) return;
    setSending(true);
    try {
      const r = await api<{ reply: string }>(`/agencies/${a.id}/messages`, { method: 'POST', body: { body: msg } });
      setReply(r.reply); setMsg('');
    } catch (e: any) { toast(e.message, 'error'); }
    setSending(false);
  };

  return (
    <div className="pb-28">
      {/* hero in agency colors */}
      <div className="texture-diagonal relative rounded-b-[32px] px-5 pb-6 pt-4 text-white" style={{ background: `linear-gradient(160deg, ${a.color2}, ${a.color})` }}>
        <div className="texture-dots absolute inset-0 rounded-b-[32px]" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <button onClick={() => nav(-1)} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/15"><ArrowLeft size={19} /></button>
            {a.verified && <span className="chip bg-white/15 text-white"><BadgeCheck size={12} /> Verified partner</span>}
          </div>
          <div className="mt-5 flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-3xl bg-white text-xl font-extrabold shadow-float" style={{ color: a.color }}>{a.short}</div>
            <div className="min-w-0">
              <h1 className="text-[20px] font-extrabold leading-tight">{a.name}</h1>
              <p className="mt-0.5 text-[12px] font-semibold text-white/70">{a.tagline}</p>
              <p className="mt-1 flex items-center gap-1 text-[12px] font-bold"><Star size={12} className="fill-amber-400 text-amber-400" /> {a.rating.toFixed(1)} <span className="text-white/50">({a.reviews.toLocaleString()} reviews)</span></p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[[String(a.founded), 'Since'], [String(a.fleet), 'Buses'], [String(routes.length), 'Routes']].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white/12 py-2.5 backdrop-blur">
                <p className="text-[16px] font-extrabold">{v}</p>
                <p className="text-[10px] font-bold uppercase tracking-wide text-white/60">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* tabs */}
      <div className="sticky top-0 z-20 -mt-4 px-5">
        <div className="card flex p-1.5">
          {(['routes', 'timetable', 'about'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-2xl py-2.5 text-[12.5px] font-extrabold capitalize transition ${tab === t ? 'bg-brand-500 text-white shadow-float' : 'text-slate-400'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 px-5">
        {tab === 'routes' && (
          <div className="space-y-3">
            {routes.map((r, i) => (
              <div key={i} className="card p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[14px] font-extrabold text-slate-800">{cityLabel(r.from)} → {cityLabel(r.to)}</p>
                  <span className="text-[13px] font-extrabold text-brand-600">from {money(r.from_price)}</span>
                </div>
                <p className="mt-0.5 text-[11px] font-bold text-slate-400">{r.km} km · departures:</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {r.times.map((t) => <span key={t} className="chip bg-brand-50 text-brand-600"><Clock size={10} /> {t}</span>)}
                </div>
                <button onClick={() => nav(`/search?from=${r.from}&to=${r.to}&date=${new Date().toISOString().slice(0, 10)}&seats=1`)}
                  className="btn-secondary mt-3 w-full px-4 py-2.5 text-[12.5px]">Search seats on this route</button>
              </div>
            ))}
          </div>
        )}

        {tab === 'timetable' && (
          <div className="space-y-3">
            <p className="text-[11.5px] font-bold text-slate-400">Next departures, updated live. Delayed buses show their new time.</p>
            {next_trips.length === 0 ? <p className="py-8 text-center text-[13px] font-bold text-slate-400">No upcoming departures.</p> :
              next_trips.map((t) => <TripCard key={t.id} trip={t} compact onClick={() => nav(`/trip/${t.id}`)} />)}
          </div>
        )}

        {tab === 'about' && (
          <div className="space-y-4">
            <div className="card p-4">
              <p className="text-[13px] font-semibold leading-relaxed text-slate-600">{a.about}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {a.amenities.map((am) => {
                  const Icon = AMENITY_ICONS[am] || Check;
                  return <span key={am} className="chip bg-brand-50 text-brand-600"><Icon size={11} /> {am}</span>;
                })}
              </div>
            </div>

            <div className="card p-4">
              <p className="mb-2.5 flex items-center gap-2 text-[13.5px] font-extrabold text-slate-800"><ShieldCheck size={16} className="text-emerald-500" /> Cancellation & refund policy</p>
              <div className="space-y-1.5">
                {a.refund_policy.map((t, i) => (
                  <div key={i} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-[12px] font-bold">
                    <span className="text-slate-500">{t.hours >= 24 ? `${t.hours / 24}+ day(s) before departure` : t.hours > 0 ? `${t.hours}–${a.refund_policy[i - 1]?.hours ?? 24} h before` : 'Under ' + (a.refund_policy[i - 1]?.hours ?? 6) + ' h before'}</span>
                    <span className="text-emerald-600">{t.percent}% refund</span>
                  </div>
                ))}
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-[12px] font-bold">
                  <span className="text-slate-500">After departure</span><span className="text-slate-400">No refund</span>
                </div>
                <p className="pt-1 text-[10.5px] font-semibold text-slate-400">If {a.short} cancels the trip, you get a 100% refund automatically.</p>
              </div>
            </div>

            <div className="card p-4">
              <p className="mb-2 flex items-center gap-2 text-[13.5px] font-extrabold text-slate-800"><Luggage size={16} className="text-brand-500" /> Luggage policy</p>
              <p className="text-[12.5px] font-semibold leading-relaxed text-slate-500">{a.luggage_policy}</p>
              <p className="mt-2 rounded-xl bg-brand-50 px-3 py-2 text-[11px] font-bold text-brand-600">Every bag booked on Busify gets a scannable tag on your ticket.</p>
            </div>

            <div className="card p-4">
              <p className="mb-2.5 flex items-center gap-2 text-[13.5px] font-extrabold text-slate-800"><MapPin size={16} className="text-brand-500" /> Terminals</p>
              <div className="space-y-2">
                {stations.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-extrabold text-slate-700">{s.name}</p>
                      <p className="text-[11px] font-semibold text-slate-400">{cityLabel(s.city)}</p>
                    </div>
                    <a className="grid h-8 w-8 place-items-center rounded-xl bg-brand-500 text-white" target="_blank" rel="noreferrer"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}>
                      <Navigation size={14} />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* contact bar */}
      <div className="absolute inset-x-0 bottom-0 z-30 border-t border-slate-100 bg-white/95 p-4 backdrop-blur">
        <div className="flex gap-2.5">
          <a href={`tel:${a.phone}`} className="btn-secondary grid h-12 w-12 place-items-center !p-0"><Phone size={18} /></a>
          <a href={`https://wa.me/${a.whatsapp}`} target="_blank" rel="noreferrer" className="btn-secondary grid h-12 w-12 place-items-center !p-0"><MessageCircle size={18} /></a>
          <Button className="flex-1" onClick={() => setContactOpen(true)}><Send size={16} /> Message agency</Button>
        </div>
      </div>

      <Sheet open={contactOpen} onClose={() => { setContactOpen(false); setReply(null); }} title={`Contact ${a.name}`}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <a href={`tel:${a.phone}`} className="btn-secondary px-4 py-3 text-[12.5px]"><Phone size={15} /> Call</a>
            <a href={`https://wa.me/${a.whatsapp}`} target="_blank" rel="noreferrer" className="btn-secondary px-4 py-3 text-[12.5px]"><MessageCircle size={15} /> WhatsApp</a>
          </div>
          <a href={`mailto:${a.email}`} className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-3 text-[12.5px] font-bold text-slate-500"><Mail size={15} /> {a.email}</a>
          {reply && <div className="rounded-2xl rounded-tl-md bg-brand-50 px-4 py-3 text-[12.5px] font-semibold leading-relaxed text-brand-800">{reply}</div>}
          <textarea className="input min-h-[90px] resize-none" placeholder={`Ask about departures, luggage, refunds…`} value={msg} onChange={(e) => setMsg(e.target.value)} />
          <Button full loading={sending} onClick={sendMsg}><Send size={15} /> Send message</Button>
          {!user && <p className="text-center text-[11px] font-bold text-slate-400">You'll be asked to sign in first.</p>}
        </div>
      </Sheet>
    </div>
  );
}
