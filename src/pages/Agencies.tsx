import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, ChevronRight, Building2, Plus, MapPin } from 'lucide-react';
import { api } from '../lib/api';
import type { Agency } from '../lib/types';
import { money, cityLabel } from '../lib/format';
import { Input, Select, Spinner, EmptyState } from '../components/ui';
import { AgencyBadge } from '../components/brand';
import { useApp } from '../state/app';

export default function Agencies() {
  const nav = useNavigate();
  const { meta } = useApp();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [agencies, setAgencies] = useState<Agency[] | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (q) p.set('q', q);
      if (city) p.set('city', city);
      api<{ agencies: Agency[] }>(`/agencies?${p}`).then((r) => setAgencies(r.agencies)).catch(() => setAgencies([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, city]);

  return (
    <div className="pb-8">
      <div className="hero-gradient texture-grid relative rounded-b-[30px] px-5 pb-6 pt-6 text-white">
        <div className="texture-dots absolute inset-0 rounded-b-[30px]" />
        <div className="relative">
          <h1 className="text-[22px] font-extrabold">Bus agencies</h1>
          <p className="mt-0.5 text-[12px] font-semibold text-white/60">{agencies?.length ?? '…'} operators across Cameroon, one directory.</p>
          <div className="mt-4 flex gap-2.5">
            <div className="flex-1">
              <Input placeholder="Search agency or city…" icon={<Search size={16} />} value={q} onChange={(e: any) => setQ(e.target.value)} />
            </div>
            <Select className="w-[130px]" value={city} onChange={(e: any) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {Object.keys(meta?.cities || {}).map((c) => <option key={c} value={c}>{cityLabel(c)}</option>)}
            </Select>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-3 px-5">
        {agencies === null ? <Spinner /> : agencies.length === 0 ? (
          <EmptyState icon={<Building2 size={26} />} title="No agencies found" text="Try a different search or city." />
        ) : agencies.map((a) => (
          <button key={a.id} onClick={() => nav(`/agencies/${a.slug}`)} className="card w-full p-4 text-left transition hover:shadow-float active:scale-[.99]">
            <div className="flex items-center gap-3.5">
              <AgencyBadge agency={a} size={50} verified={a.verified} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-extrabold text-slate-800">{a.name}</p>
                <p className="truncate text-[11.5px] font-semibold text-slate-400">{a.tagline}</p>
                <div className="mt-1 flex items-center gap-2 text-[11px] font-bold">
                  <span className="flex items-center gap-1 text-amber-500"><Star size={11} className="fill-amber-400 text-amber-400" /> {a.rating.toFixed(1)}</span>
                  <span className="text-slate-300">({a.reviews.toLocaleString()})</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-400">{a.routes_count} routes</span>
                </div>
              </div>
              <ChevronRight size={18} className="shrink-0 text-slate-300" />
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-100 pt-3">
              <div className="flex flex-wrap gap-1">
                {(a.cities || []).slice(0, 4).map((c) => (
                  <span key={c} className="chip bg-brand-50 text-brand-600"><MapPin size={9} /> {cityLabel(c)}</span>
                ))}
                {(a.cities?.length || 0) > 4 && <span className="chip bg-slate-50 text-slate-400">+{(a.cities?.length || 0) - 4}</span>}
              </div>
              {a.from_price != null && <span className="text-[11.5px] font-extrabold text-brand-600">from {money(a.from_price)}</span>}
            </div>
          </button>
        ))}

        <button onClick={() => nav('/list-agency')} className="texture-dots-blue w-full rounded-3xl border-2 border-dashed border-brand-200 bg-brand-50/50 p-5 text-center transition hover:bg-brand-50">
          <span className="mx-auto mb-2 grid h-11 w-11 place-items-center rounded-2xl bg-brand-500 text-white"><Plus size={20} /></span>
          <p className="text-[13.5px] font-extrabold text-brand-700">Run a bus agency?</p>
          <p className="mt-0.5 text-[11.5px] font-semibold text-slate-400">List your agency on Busify and reach thousands of travellers.</p>
        </button>
      </div>
    </div>
  );
}
