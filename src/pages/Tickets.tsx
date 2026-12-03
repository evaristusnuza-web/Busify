import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket as TicketIcon, Navigation, ChevronRight, CreditCard } from 'lucide-react';
import { api } from '../lib/api';
import type { Booking } from '../lib/types';
import { money, time, dayLabel, cityLabel } from '../lib/format';
import { Spinner, EmptyState, usePoll } from '../components/ui';
import { AgencyBadge, BookingStatusChip, StatusBadge } from '../components/brand';
import { useApp } from '../state/app';

const TABS = ['Upcoming', 'Past', 'Cancelled'] as const;

export default function Tickets() {
  const nav = useNavigate();
  const { user } = useApp();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Upcoming');
  const [bookings, setBookings] = useState<Booking[] | null>(null);

  usePoll(() => {
    if (!user) { setBookings([]); return; }
    api<{ bookings: Booking[] }>('/bookings').then((r) => setBookings(r.bookings)).catch(() => setBookings([]));
  }, 20000, [user?.id]);

  const groups = {
    Upcoming: (bookings || []).filter((b) => ['paid', 'pending_payment'].includes(b.status) && !['arrived'].includes(b.trip.status)),
    Past: (bookings || []).filter((b) => b.status === 'completed' || (b.status === 'paid' && b.trip.status === 'arrived')),
    Cancelled: (bookings || []).filter((b) => b.status === 'cancelled'),
  };
  const list = groups[tab];

  return (
    <div className="pb-8">
      <div className="hero-gradient texture-waves relative rounded-b-[30px] px-5 pb-5 pt-6 text-white">
        <div className="texture-dots absolute inset-0 rounded-b-[30px]" />
        <div className="relative">
          <h1 className="text-[22px] font-extrabold">My tickets</h1>
          <p className="mt-0.5 text-[12px] font-semibold text-white/60">Digital tickets with QR boarding & luggage tags.</p>
          <div className="mt-4 flex rounded-2xl bg-white/12 p-1 backdrop-blur">
            {TABS.map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-xl py-2.5 text-[12px] font-extrabold transition ${tab === t ? 'bg-white text-brand-700 shadow-float' : 'text-white/70'}`}>
                {t} {groups[t].length > 0 && <span className="opacity-60">({groups[t].length})</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-3 px-5">
        {!user ? (
          <EmptyState icon={<TicketIcon size={26} />} title="Sign in to see your tickets" text="Your bookings, QR codes and luggage tags live in your account." action="Sign in" onAction={() => nav('/login', { state: { from: '/tickets' } })} />
        ) : bookings === null ? <Spinner /> : list.length === 0 ? (
          <EmptyState icon={<TicketIcon size={26} />} title={`No ${tab.toLowerCase()} tickets`}
            text={tab === 'Upcoming' ? 'Book a seat on any agency and your ticket appears here instantly.' : 'Nothing here yet.'}
            action={tab === 'Upcoming' ? 'Search buses' : undefined} onAction={() => nav('/')} />
        ) : list.map((b) => (
          <button key={b.id} onClick={() => nav(b.status === 'pending_payment' ? `/checkout/${b.id}` : `/ticket/${b.id}`)}
            className="card w-full p-4 text-left transition hover:shadow-float active:scale-[.99]">
            <div className="flex items-center gap-3">
              <AgencyBadge agency={b.agency} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-extrabold text-slate-800">{cityLabel(b.trip.from_city)} → {cityLabel(b.trip.to_city)}</p>
                <p className="text-[11px] font-bold text-slate-400">{b.agency.name}</p>
              </div>
              <BookingStatusChip status={b.status} refundStatus={b.refund_status} />
            </div>
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5">
              <div className="text-[11.5px] font-bold text-slate-500">
                <p>{dayLabel(b.trip.eff_depart_at)} · {time(b.trip.eff_depart_at)}</p>
                <p className="text-slate-400">Seats {b.seats.join(', ')} · {b.reference}</p>
              </div>
              <div className="text-right">
                <p className="text-[13.5px] font-extrabold text-brand-600">{money(b.total)}</p>
                {b.trip.status === 'in_transit' && b.status === 'paid' ? (
                  <span className="chip bg-sky-50 text-sky-600"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" /> Live</span>
                ) : b.status === 'pending_payment' ? (
                  <span className="chip bg-amber-50 text-amber-600"><CreditCard size={10} /> Pay now</span>
                ) : (
                  <StatusBadge status={b.trip.status} delay={b.trip.delay_min} size="xs" />
                )}
              </div>
            </div>
            {b.trip.status === 'in_transit' && b.status === 'paid' && (
              <span onClick={(e) => { e.stopPropagation(); nav(`/tracking/${b.id}`); }}
                className="btn-secondary mt-3 w-full px-4 py-2.5 text-[12px]"><Navigation size={14} /> Track this bus live</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
