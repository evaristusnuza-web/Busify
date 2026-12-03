import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Clock, Bus, Ticket, Luggage, Banknote, AlertTriangle, Sparkles, CheckCheck, Radio } from 'lucide-react';
import { api } from '../lib/api';
import type { AppNotification } from '../lib/types';
import { relTime } from '../lib/format';
import { PageHeader, Spinner, EmptyState, usePoll } from '../components/ui';
import { useApp } from '../state/app';

const TYPE_STYLE: Record<string, { icon: any; cls: string }> = {
  delay: { icon: Clock, cls: 'bg-amber-50 text-amber-500' },
  boarding: { icon: Ticket, cls: 'bg-brand-50 text-brand-500' },
  tracking: { icon: Bus, cls: 'bg-sky-50 text-sky-500' },
  booking: { icon: Ticket, cls: 'bg-emerald-50 text-emerald-500' },
  luggage: { icon: Luggage, cls: 'bg-indigo-50 text-indigo-500' },
  refund: { icon: Banknote, cls: 'bg-emerald-50 text-emerald-500' },
  alert: { icon: AlertTriangle, cls: 'bg-red-50 text-red-500' },
  welcome: { icon: Sparkles, cls: 'bg-brand-50 text-brand-500' },
  route: { icon: Radio, cls: 'bg-amber-50 text-amber-500' },
};

export default function Notifications() {
  const nav = useNavigate();
  const { user, refreshUnread } = useApp();
  const [items, setItems] = useState<AppNotification[] | null>(null);

  usePoll(() => {
    if (!user) { setItems([]); return; }
    api<{ notifications: AppNotification[] }>('/notifications').then((r) => setItems(r.notifications)).catch(() => setItems([]));
  }, 15000, [user?.id]);

  const open = async (n: AppNotification) => {
    if (!n.read) {
      await api('/notifications/read', { method: 'POST', body: { ids: [n.id] } }).catch(() => {});
      setItems((x) => (x || []).map((i) => (i.id === n.id ? { ...i, read: true } : i)));
      refreshUnread();
    }
    if (n.booking_id) nav(`/ticket/${n.booking_id}`);
    else if (n.type === 'tracking') nav('/tracking');
  };

  const markAll = async () => {
    await api('/notifications/read', { method: 'POST', body: {} }).catch(() => {});
    setItems((x) => (x || []).map((i) => ({ ...i, read: true })));
    refreshUnread();
  };

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const groups = [
    { label: 'Today', items: (items || []).filter((n) => n.created_at >= today.getTime()) },
    { label: 'Earlier', items: (items || []).filter((n) => n.created_at < today.getTime()) },
  ];

  return (
    <div className="pb-8">
      <PageHeader title="Notifications" subtitle="Departure updates, delays & travel alerts"
        right={items && items.some((n) => !n.read) ? (
          <button onClick={markAll} className="grid h-10 w-10 place-items-center rounded-2xl bg-white text-brand-500 shadow-card"><CheckCheck size={18} /></button>
        ) : undefined} />
      <div className="px-5">
        {!user ? (
          <EmptyState icon={<Bell size={26} />} title="Sign in for travel alerts" text="Delays, boarding calls, refunds and luggage updates appear here." action="Sign in" onAction={() => nav('/login', { state: { from: '/notifications' } })} />
        ) : items === null ? <Spinner /> : items.length === 0 ? (
          <EmptyState icon={<Bell size={26} />} title="All quiet" text="We'll ping you the moment anything changes on your trips." />
        ) : groups.map((g) => g.items.length > 0 && (
          <div key={g.label} className="mb-5">
            <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-widest text-slate-400">{g.label}</p>
            <div className="space-y-2.5">
              {g.items.map((n) => {
                const st = TYPE_STYLE[n.type] || TYPE_STYLE.welcome;
                const Icon = st.icon;
                return (
                  <button key={n.id} onClick={() => open(n)} className={`card w-full p-3.5 text-left transition hover:shadow-float ${!n.read ? 'ring-2 ring-brand-100' : ''}`}>
                    <div className="flex gap-3">
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${st.cls}`}><Icon size={18} /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[12.5px] font-extrabold text-slate-800">{n.title}</p>
                          {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
                        </div>
                        <p className="mt-0.5 text-[11.5px] font-semibold leading-relaxed text-slate-500">{n.body}</p>
                        <p className="mt-1 text-[10px] font-bold text-slate-300">{relTime(n.created_at)}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
