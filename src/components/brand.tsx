import React from 'react';
import { BadgeCheck } from 'lucide-react';
import type { Agency, TripStatus } from '../lib/types';

export function Logo({ size = 44, badge = false }: { size?: number; badge?: boolean }) {
  return (
    <img
      src={badge ? '/logo-badge.png' : '/logo.png'}
      alt="Busify" width={size} height={size}
      style={{ width: size, height: size, objectFit: 'contain' }}
      draggable={false}
    />
  );
}

export function Wordmark({ light = false, size = 'text-xl' }: { light?: boolean; size?: string }) {
  return (
    <span className={`${size} font-extrabold tracking-tight ${light ? 'text-white' : 'text-brand-900'}`}>
      Bus<span className="text-sky-400">ify</span>
    </span>
  );
}

export function AgencyBadge({ agency, size = 44, verified = false }: { agency: Pick<Agency, 'short' | 'color' | 'color2'>; size?: number; verified?: boolean }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        className="grid h-full w-full place-items-center rounded-2xl font-extrabold text-white texture-diagonal"
        style={{ background: `linear-gradient(135deg, ${agency.color}, ${agency.color2})`, fontSize: size * 0.34 }}
      >
        {agency.short}
      </div>
      {verified && (
        <span className="absolute -bottom-1 -right-1 grid h-4.5 w-4.5 place-items-center rounded-full bg-white" style={{ width: 18, height: 18 }}>
          <BadgeCheck size={15} className="text-sky-500" fill="#e0f2fe" />
        </span>
      )}
    </div>
  );
}

export function StatusBadge({ status, delay = 0, size = 'sm' }: { status: TripStatus; delay?: number; size?: 'sm' | 'xs' }) {
  let label = '', cls = '', dot = '';
  if (status === 'cancelled') { label = 'Cancelled'; cls = 'bg-red-50 text-red-600'; dot = 'bg-red-500'; }
  else if (status === 'arrived') { label = 'Arrived'; cls = 'bg-slate-100 text-slate-500'; dot = 'bg-slate-400'; }
  else if (status === 'in_transit') { label = 'On the way'; cls = 'bg-sky-50 text-sky-600'; dot = 'bg-sky-500 animate-pulse'; }
  else if (status === 'boarding') { label = 'Boarding'; cls = 'bg-brand-50 text-brand-600'; dot = 'bg-brand-500 animate-pulse'; }
  else if (delay > 0) { label = `Delayed +${delay}m`; cls = 'bg-amber-50 text-amber-600'; dot = 'bg-amber-500'; }
  else { label = 'On time'; cls = 'bg-emerald-50 text-emerald-600'; dot = 'bg-emerald-500'; }
  return (
    <span className={`chip ${cls} ${size === 'xs' ? '!px-2 !py-0.5 !text-[10px]' : ''}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} /> {label}
    </span>
  );
}

export function BookingStatusChip({ status, refundStatus }: { status: string; refundStatus?: string | null }) {
  const map: Record<string, [string, string]> = {
    paid: ['Confirmed', 'bg-emerald-50 text-emerald-600'],
    pending_payment: ['Awaiting payment', 'bg-amber-50 text-amber-600'],
    completed: ['Completed', 'bg-slate-100 text-slate-500'],
    cancelled: [refundStatus === 'refunded' ? 'Refunded' : refundStatus === 'processing' ? 'Refund processing' : 'Cancelled', refundStatus ? 'bg-sky-50 text-sky-600' : 'bg-red-50 text-red-500'],
  };
  const [label, cls] = map[status] || [status, 'bg-slate-100 text-slate-500'];
  return <span className={`chip ${cls}`}>{label}</span>;
}
