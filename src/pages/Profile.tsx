import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, Bell, Building2, HelpCircle, Info, LogOut, ChevronRight, User, Phone, Mail, BadgeCheck, Wallet, ShieldCheck, Luggage, Navigation, Pencil, Plus } from 'lucide-react';
import { api } from '../lib/api';
import type { Booking } from '../lib/types';
import { PageHeader, Button, Input, Sheet, Toggle } from '../components/ui';
import { Logo, Wordmark } from '../components/brand';
import { useApp } from '../state/app';
import { useToast } from '../state/toast';

export default function Profile() {
  const nav = useNavigate();
  const { user, setUser, logout, meta, unread } = useApp();
  const { toast } = useToast();
  const [stats, setStats] = useState({ trips: 0, upcoming: 0 });
  const [editOpen, setEditOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [busy, setBusy] = useState(false);
  const [alerts, setAlerts] = useState(localStorage.getItem('busify_alerts') !== '0');
  const [promos, setPromos] = useState(localStorage.getItem('busify_promos') === '1');

  useEffect(() => {
    if (!user) return;
    api<{ bookings: Booking[] }>('/bookings').then((r) => {
      setStats({
        trips: r.bookings.filter((b) => b.status === 'completed').length,
        upcoming: r.bookings.filter((b) => b.status === 'paid' && b.trip.status !== 'arrived').length,
      });
    }).catch(() => {});
  }, [user?.id]);

  const saveProfile = async () => {
    setBusy(true);
    try {
      const r = await api<{ user: any }>('/me', { method: 'PATCH', body: { name, phone } });
      setUser(r.user); setEditOpen(false); toast('Profile updated.', 'success');
    } catch (e: any) { toast(e.message, 'error'); }
    setBusy(false);
  };

  const menu = [
    { icon: Ticket, label: 'My tickets', sub: `${stats.upcoming} upcoming`, action: () => nav('/tickets') },
    { icon: Bell, label: 'Notifications', sub: unread ? `${unread} unread` : 'All caught up', action: () => nav('/notifications') },
    { icon: Wallet, label: 'Payment methods', sub: 'MTN MoMo · Orange Money via Campay', action: () => setPayOpen(true) },
    { icon: Building2, label: 'List your agency', sub: 'Join the Busify network', action: () => nav('/list-agency') },
    { icon: HelpCircle, label: 'Help & support', sub: 'Refunds, luggage, tracking', action: () => setHelpOpen(true) },
    { icon: Info, label: 'About Busify', sub: 'Version 1.0.0', action: () => setAboutOpen(true) },
  ];

  return (
    <div className="pb-8">
      <div className="hero-gradient texture-dots relative rounded-b-[30px] px-5 pb-6 pt-6 text-white">
        <div className="texture-topo absolute inset-0 rounded-b-[30px]" />
        <div className="relative">
          <h1 className="text-[22px] font-extrabold">My profile</h1>
          {user ? (
            <div className="mt-4 flex items-center gap-4">
              <div className="grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-sky-400 to-brand-500 text-xl font-extrabold shadow-float">
                {user.name.split(' ').map((x) => x[0]).slice(0, 2).join('')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[17px] font-extrabold">{user.name} {user.verified && <BadgeCheck size={16} className="text-sky-300" />}</p>
                <p className="truncate text-[11.5px] font-semibold text-white/60">{user.email}</p>
                {user.phone && <p className="text-[11.5px] font-semibold text-white/60">{user.phone}</p>}
              </div>
              <button onClick={() => { setName(user.name); setPhone(user.phone || ''); setEditOpen(true); }} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/15"><Pencil size={16} /></button>
            </div>
          ) : (
            <div className="mt-4">
              <p className="text-[13px] font-semibold text-white/70">Sign in to manage tickets, refunds and alerts.</p>
              <div className="mt-3 flex gap-2.5">
                <Button variant="white" className="flex-1" onClick={() => nav('/login')}>Sign in</Button>
                <Button className="flex-1 !bg-white/15 !shadow-none" onClick={() => nav('/register')}>Create account</Button>
              </div>
            </div>
          )}
          {user && (
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white/12 py-3 text-center backdrop-blur"><p className="text-[18px] font-extrabold">{stats.upcoming}</p><p className="text-[10px] font-bold uppercase tracking-wide text-white/60">Upcoming</p></div>
              <div className="rounded-2xl bg-white/12 py-3 text-center backdrop-blur"><p className="text-[18px] font-extrabold">{stats.trips}</p><p className="text-[10px] font-bold uppercase tracking-wide text-white/60">Trips taken</p></div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-2.5 px-5">
        {menu.map((m) => (
          <button key={m.label} onClick={m.action} className="card flex w-full items-center gap-3.5 p-4 text-left transition hover:shadow-float">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-50 text-brand-500"><m.icon size={18} /></span>
            <div className="flex-1">
              <p className="text-[13.5px] font-extrabold text-slate-800">{m.label}</p>
              <p className="text-[10.5px] font-bold text-slate-400">{m.sub}</p>
            </div>
            <ChevronRight size={17} className="text-slate-300" />
          </button>
        ))}

        <div className="card p-4">
          <p className="mb-3 text-[13.5px] font-extrabold text-slate-800">Preferences</p>
          <div className="flex items-center justify-between py-1.5">
            <div><p className="text-[12.5px] font-bold text-slate-600">Travel alerts</p><p className="text-[10.5px] font-semibold text-slate-400">Delays, boarding & route changes</p></div>
            <Toggle checked={alerts} onChange={(v) => { setAlerts(v); localStorage.setItem('busify_alerts', v ? '1' : '0'); }} />
          </div>
          <div className="flex items-center justify-between py-1.5">
            <div><p className="text-[12.5px] font-bold text-slate-600">Promotions</p><p className="text-[10.5px] font-semibold text-slate-400">Deals & new agencies</p></div>
            <Toggle checked={promos} onChange={(v) => { setPromos(v); localStorage.setItem('busify_promos', v ? '1' : '0'); }} />
          </div>
        </div>

        {user && (
          <Button variant="danger" full onClick={async () => { await logout(); toast('Signed out. Safe travels! 👋', 'info'); nav('/'); }}>
            <LogOut size={16} /> Sign out
          </Button>
        )}
      </div>

      <Sheet open={editOpen} onClose={() => setEditOpen(false)} title="Edit profile">
        <div className="space-y-3.5">
          <Input label="Full name" icon={<User size={16} />} value={name} onChange={(e: any) => setName(e.target.value)} />
          <Input label="Phone" icon={<Phone size={16} />} value={phone} onChange={(e: any) => setPhone(e.target.value)} placeholder="+237 6XX XXX XXX" />
          <Button full loading={busy} onClick={saveProfile}>Save changes</Button>
        </div>
      </Sheet>

      <Sheet open={payOpen} onClose={() => setPayOpen(false)} title="Payment methods">
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FFCC00] text-[10px] font-black">MTN</span>
            <div className="flex-1"><p className="text-[13px] font-extrabold text-slate-800">MTN Mobile Money</p><p className="text-[10.5px] font-bold text-slate-400">Pay per booking · USSD approval</p></div>
            <ShieldCheck size={18} className="text-emerald-500" />
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FF7900] text-[10px] font-black text-white">OM</span>
            <div className="flex-1"><p className="text-[13px] font-extrabold text-slate-800">Orange Money</p><p className="text-[10.5px] font-bold text-slate-400">Pay per booking · USSD approval</p></div>
            <ShieldCheck size={18} className="text-emerald-500" />
          </div>
          <p className="text-[11.5px] font-semibold leading-relaxed text-slate-500">
            All payments & refunds are processed by <b>Campay</b>, a licensed payment aggregator in Cameroon. Busify never stores your MoMo PIN.
            Current mode: <b className="text-brand-600">{meta?.payments_mode === 'live' ? 'LIVE' : 'DEMO (simulated)'}</b>.
          </p>
        </div>
      </Sheet>

      <Sheet open={helpOpen} onClose={() => setHelpOpen(false)} title="Help & support">
        <div className="space-y-3 text-[12.5px] font-semibold leading-relaxed text-slate-600">
          {[
            ['How do refunds work?', 'Each agency publishes its refund tiers (shown before you pay). Cancel from your ticket and Campay returns the money to your MoMo number. Agency cancellations always refund 100%.'],
            ['My bus is delayed — what now?', 'The ticket and tracking page update automatically with the new departure time, and you get a notification. No need to wait at the park.'],
            ['How does luggage tagging work?', 'Add your bags when booking. Each gets a tag code on your ticket. The agency scans it at loading and delivery — show your tag to claim.'],
            ['Can I book for someone else?', 'Yes — enter their name in the passenger details. The QR ticket can be shared as a screenshot.'],
          ].map(([q, a]) => (
            <div key={q} className="rounded-2xl bg-slate-50 p-4"><p className="font-extrabold text-slate-800">{q}</p><p className="mt-1 text-slate-500">{a}</p></div>
          ))}
          <a href="mailto:support@busify.cm" className="btn-secondary w-full px-4 py-3 text-[12.5px]"><Mail size={15} /> support@busify.cm</a>
        </div>
      </Sheet>

      <Sheet open={aboutOpen} onClose={() => setAboutOpen(false)} title="About Busify">
        <div className="flex flex-col items-center pb-2 text-center">
          <div className="grid h-20 w-20 place-items-center rounded-3xl bg-brand-50"><Logo size={58} /></div>
          <div className="mt-3"><Wordmark /></div>
          <p className="mt-1 text-[11px] font-bold text-slate-400">Book · Track · Travel — v1.0.0</p>
          <p className="mt-4 text-[12.5px] font-semibold leading-relaxed text-slate-500">
            Busify brings every bus agency in Cameroon into one app: honest departure times, guaranteed seats, mobile money payments, live tracking and tagged luggage — from Douala to Maroua.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {[['Seat guarantee', ShieldCheck], ['Live GPS', Navigation], ['Luggage tags', Luggage], ['Campay', Wallet]].map(([l, I]: any) => (
              <span key={l} className="chip bg-brand-50 text-brand-600"><I size={11} /> {l}</span>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
