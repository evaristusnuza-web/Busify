import React, { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Building2, Ticket, Navigation, User } from 'lucide-react';
import { useApp } from '../state/app';

const TABS = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/agencies', label: 'Agencies', icon: Building2 },
  { path: '/tickets', label: 'Tickets', icon: Ticket },
  { path: '/tracking', label: 'Track', icon: Navigation },
  { path: '/profile', label: 'Profile', icon: User },
];

export default function AppShell() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { unread } = useApp();
  const scrollRef = useRef<HTMLDivElement>(null);
  const isTab = TABS.some((t) => t.path === pathname);

  useEffect(() => { scrollRef.current?.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="app-bg h-dvh w-full">
      <div className="app-column">
        <div ref={scrollRef} className="scrollbar-hide flex-1 overflow-y-auto overscroll-contain">
          <Outlet />
        </div>
        {isTab && (
          <nav className="no-print relative z-30 border-t border-slate-100 bg-white/95 pb-[max(env(safe-area-inset-bottom),6px)] pt-1 shadow-nav backdrop-blur">
            <div className="flex px-2">
              {TABS.map((t) => {
                const active = pathname === t.path;
                const Icon = t.icon;
                return (
                  <button key={t.path} onClick={() => nav(t.path)} className={`nav-item ${active ? 'active' : ''}`}>
                    <span className={`relative grid h-8 w-14 place-items-center rounded-2xl transition ${active ? 'bg-brand-50' : ''}`}>
                      <Icon size={19} strokeWidth={active ? 2.6 : 2} />
                      {t.path === '/profile' && unread > 0 && (
                        <span className="absolute right-2.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold text-white">{unread}</span>
                      )}
                    </span>
                    {t.label}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
