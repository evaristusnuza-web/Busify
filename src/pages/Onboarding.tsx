import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { Button } from '../components/ui';

function Art({ variant }: { variant: number }) {
  if (variant === 0)
    return (
      <svg viewBox="0 0 300 220" className="w-full max-w-[300px]">
        <circle cx="150" cy="110" r="95" fill="#DCE8FC" />
        <circle cx="150" cy="110" r="95" fill="url(#ob-dots)" />
        <defs>
          <pattern id="ob-dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#1D5FCC" opacity=".15" /></pattern>
        </defs>
        {/* bus */}
        <g transform="translate(85,55)">
          <rect x="0" y="0" width="130" height="92" rx="18" fill="#1D5FCC" />
          <rect x="0" y="0" width="65" height="92" rx="18" fill="#174AA6" />
          <rect x="14" y="14" width="102" height="34" rx="8" fill="#EAF1FD" />
          <rect x="22" y="60" width="26" height="12" rx="6" fill="#EAF1FD" opacity=".85" />
          <rect x="82" y="60" width="26" height="12" rx="6" fill="#EAF1FD" opacity=".85" />
          <circle cx="28" cy="92" r="12" fill="#0A2149" /><circle cx="28" cy="92" r="5" fill="#7FA9F2" />
          <circle cx="102" cy="92" r="12" fill="#0A2149" /><circle cx="102" cy="92" r="5" fill="#7FA9F2" />
        </g>
        {/* ticket */}
        <g transform="translate(178,128) rotate(8)">
          <rect width="86" height="52" rx="10" fill="#fff" stroke="#B9D0F9" strokeWidth="2" />
          <rect x="10" y="10" width="40" height="7" rx="3.5" fill="#1D5FCC" />
          <rect x="10" y="23" width="56" height="5" rx="2.5" fill="#B9D0F9" />
          <rect x="10" y="33" width="30" height="5" rx="2.5" fill="#B9D0F9" />
          <circle cx="72" cy="36" r="9" fill="#38BDF8" />
          <path d="M68 36l3 3 6-6" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
        <circle cx="62" cy="62" r="7" fill="#38BDF8" opacity=".7" />
        <circle cx="248" cy="80" r="5" fill="#1D5FCC" opacity=".4" />
      </svg>
    );
  if (variant === 1)
    return (
      <svg viewBox="0 0 300 220" className="w-full max-w-[300px]">
        <circle cx="150" cy="110" r="95" fill="#DCE8FC" />
        <path d="M60 160 Q110 70 165 118 T245 70" fill="none" stroke="#7FA9F2" strokeWidth="4" strokeDasharray="9 8" strokeLinecap="round" />
        <g transform="translate(140,92)">
          <rect width="52" height="36" rx="9" fill="#1D5FCC" stroke="#fff" strokeWidth="3" />
          <rect x="7" y="7" width="15" height="10" rx="3" fill="#EAF1FD" />
          <rect x="30" y="7" width="15" height="10" rx="3" fill="#EAF1FD" />
          <circle cx="13" cy="30" r="3.4" fill="#EAF1FD" /><circle cx="39" cy="30" r="3.4" fill="#EAF1FD" />
        </g>
        <g transform="translate(226,38)">
          <path d="M19 0C8.5 0 0 8.5 0 19c0 14 19 32 19 32s19-18 19-32C38 8.5 29.5 0 19 0z" fill="#0A2149" />
          <circle cx="19" cy="18" r="8" fill="#38BDF8" />
        </g>
        <g transform="translate(42,142)">
          <path d="M14 0C6.3 0 0 6.3 0 14c0 10.5 14 24 14 24s14-13.5 14-24C28 6.3 21.7 0 14 0z" fill="#1D5FCC" />
          <circle cx="14" cy="13" r="6" fill="#fff" />
        </g>
        <circle cx="80" cy="52" r="6" fill="#38BDF8" opacity=".6" />
        <circle cx="252" cy="150" r="8" fill="#7FA9F2" opacity=".5" />
      </svg>
    );
  return (
    <svg viewBox="0 0 300 220" className="w-full max-w-[300px]">
      <circle cx="150" cy="110" r="95" fill="#DCE8FC" />
      <g transform="translate(105,30)">
        <rect width="90" height="160" rx="18" fill="#0A2149" />
        <rect x="7" y="10" width="76" height="140" rx="12" fill="#EAF1FD" />
        <rect x="18" y="26" width="54" height="9" rx="4.5" fill="#B9D0F9" />
        <rect x="18" y="44" width="54" height="26" rx="7" fill="#1D5FCC" />
        <rect x="24" y="52" width="26" height="4" rx="2" fill="#fff" opacity=".9" />
        <rect x="24" y="60" width="16" height="4" rx="2" fill="#fff" opacity=".6" />
        <circle cx="60" cy="57" r="7" fill="#38BDF8" />
        <path d="M57 57l2.4 2.4 4.6-4.8" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
        <rect x="18" y="80" width="54" height="26" rx="7" fill="#fff" stroke="#B9D0F9" strokeWidth="1.6" />
        <rect x="24" y="88" width="26" height="4" rx="2" fill="#B9D0F9" />
        <rect x="24" y="96" width="16" height="4" rx="2" fill="#DCE8FC" />
        <circle cx="60" cy="93" r="7" fill="#F59E0B" />
        <rect x="18" y="118" width="54" height="18" rx="9" fill="#1D5FCC" />
        <rect x="32" y="125" width="26" height="4" rx="2" fill="#fff" />
      </g>
      <g transform="translate(52,120)">
        <circle cx="16" cy="16" r="16" fill="#F59E0B" /><circle cx="16" cy="16" r="10" fill="#FBBF24" />
        <text x="16" y="20" textAnchor="middle" fontSize="9" fontWeight="800" fill="#78350F">F</text>
      </g>
      <g transform="translate(218,60)">
        <circle cx="14" cy="14" r="14" fill="#F97316" /><circle cx="14" cy="14" r="8.5" fill="#FB923C" />
        <text x="14" y="18" textAnchor="middle" fontSize="8" fontWeight="800" fill="#7C2D12">F</text>
      </g>
      <circle cx="238" cy="150" r="6" fill="#38BDF8" opacity=".6" />
      <circle cx="70" cy="58" r="5" fill="#1D5FCC" opacity=".35" />
    </svg>
  );
}

const SLIDES = [
  { title: 'Every agency. One app.', highlight: 'One app.', text: 'Search, compare and reserve seats on all Cameroonian bus agencies — Douala to Maroua, Buea to Bertoua.' },
  { title: 'Track your bus live', highlight: 'live', text: 'Follow your bus on the map in real time, get departure updates and know exactly when to leave home.' },
  { title: 'Pay with Mobile Money', highlight: 'Mobile Money', text: 'MTN MoMo & Orange Money, secured by Campay. Instant digital ticket with QR code and luggage tags.' },
];

export default function Onboarding() {
  const [i, setI] = useState(0);
  const nav = useNavigate();
  const done = (to: string) => { localStorage.setItem('busify_onboarded', '1'); nav(to, { replace: true }); };
  const s = SLIDES[i];
  const parts = s.title.split(s.highlight);
  return (
    <div className="app-bg h-dvh">
      <div className="app-column bg-white">
        <div className="flex items-center justify-between px-6 pt-6">
          <div className="flex items-center gap-2">
            <img src="/logo.png" className="h-8 w-8 object-contain" alt="" />
            <span className="text-lg font-extrabold text-brand-900">Bus<span className="text-sky-400">ify</span></span>
          </div>
          <button onClick={() => done('/')} className="text-[13px] font-bold text-slate-400">Skip</button>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <div key={i} className="animate-fade-in"><Art variant={i} /></div>
          <h1 key={'t' + i} className="mt-8 text-[26px] font-extrabold leading-tight text-brand-950 animate-slide-up">
            {parts[0]}<span className="text-brand-500">{s.highlight}</span>{parts[1]}
          </h1>
          <p className="mt-3 max-w-[300px] text-[14px] font-medium leading-relaxed text-slate-500">{s.text}</p>
        </div>
        <div className="flex items-center justify-between px-8 pb-10">
          <div className="flex gap-2">
            {SLIDES.map((_, d) => (
              <button key={d} onClick={() => setI(d)} className={`h-2 rounded-full transition-all ${d === i ? 'w-7 bg-brand-500' : 'w-2 bg-brand-100'}`} />
            ))}
          </div>
          {i < 2 ? (
            <button onClick={() => setI(i + 1)} className="grid h-14 w-14 place-items-center rounded-full text-white shadow-float btn-primary !p-0">
              <ArrowRight size={22} />
            </button>
          ) : (
            <Button onClick={() => done('/register')} className="!rounded-full">Get started <ChevronRight size={17} /></Button>
          )}
        </div>
        <button onClick={() => done('/login')} className="pb-8 text-center text-[13px] font-bold text-brand-500">
          I already have an account
        </button>
      </div>
    </div>
  );
}
