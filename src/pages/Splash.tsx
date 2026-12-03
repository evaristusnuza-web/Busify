import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Logo, Wordmark } from '../components/brand';

export default function Splash() {
  const nav = useNavigate();
  useEffect(() => {
    const t = setTimeout(() => nav('/onboarding', { replace: true }), 2000);
    return () => clearTimeout(t);
  }, [nav]);
  return (
    <div className="app-bg grid h-dvh place-items-center">
      <div className="app-column items-center justify-center hero-gradient texture-waves">
        <div className="texture-topo absolute inset-0" />
        <div className="relative flex flex-col items-center animate-fade-in">
          <div className="grid h-32 w-32 place-items-center rounded-[36px] bg-white shadow-float">
            <Logo size={92} />
          </div>
          <div className="mt-6 text-center">
            <Wordmark light size="text-4xl" />
            <p className="mt-2 text-sm font-bold tracking-[.25em] text-sky-300 uppercase">Book · Track · Travel</p>
          </div>
          <div className="mt-12 h-1 w-32 overflow-hidden rounded-full bg-white/15">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-sky-400" style={{ animationDuration: '1s' }} />
          </div>
          <p className="absolute -bottom-24 text-[11px] font-semibold text-white/40">Every bus agency in Cameroon 🇨🇲</p>
        </div>
      </div>
    </div>
  );
}
