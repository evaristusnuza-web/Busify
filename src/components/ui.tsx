import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2, X, Minus, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function Button({ variant = 'primary', size = 'md', loading, full, className = '', children, ...props }: any) {
  const sizes = { sm: 'px-3.5 py-2 text-[13px]', md: 'px-5 py-3.5 text-[15px]', lg: 'px-6 py-4 text-base' };
  return (
    <button className={`btn-${variant} ${sizes[size as keyof typeof sizes]} ${full ? 'w-full' : ''} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <Loader2 size={17} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Input({ label, icon, error, right, className = '', ...props }: any) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      <div className="relative">
        {icon && <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>}
        <input className={`input ${icon ? 'input-icon' : ''} ${error ? 'border-red-300' : ''} ${right ? 'pr-11' : ''}`} {...props} />
        {right && <span className="absolute right-3 top-1/2 -translate-y-1/2">{right}</span>}
      </div>
      {error && <p className="mt-1 text-xs font-semibold text-red-500">{error}</p>}
    </div>
  );
}

export function Select({ label, icon, className = '', children, ...props }: any) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      <div className="relative">
        {icon && <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">{icon}</span>}
        <select className={`input appearance-none ${icon ? 'input-icon' : ''} pr-9 bg-no-repeat`} style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`, backgroundPosition: 'right 14px center' }} {...props}>
          {children}
        </select>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, back = true, right, dark = false }: any) {
  const nav = useNavigate();
  return (
    <div className={`flex items-center gap-3 px-5 pb-3 pt-4 ${dark ? 'text-white' : ''}`}>
      {back && (
        <button onClick={() => nav(-1)} className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${dark ? 'bg-white/15 text-white' : 'bg-white text-slate-700 shadow-card'}`}>
          <ArrowLeft size={19} />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[17px] font-extrabold">{title}</h1>
        {subtitle && <p className={`truncate text-xs font-semibold ${dark ? 'text-white/70' : 'text-slate-400'}`}>{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function SectionHeader({ title, action, onAction }: any) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[15px] font-extrabold text-slate-800">{title}</h2>
      {action && <button onClick={onAction} className="text-xs font-bold text-brand-500">{action}</button>}
    </div>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return <div className={`flex justify-center py-10 ${className}`}><Loader2 className="animate-spin text-brand-400" size={28} /></div>;
}

export function EmptyState({ icon, title, text, action, onAction }: any) {
  return (
    <div className="flex flex-col items-center px-8 py-12 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-brand-50 text-brand-400 texture-dots-blue">{icon}</div>
      <h3 className="text-[15px] font-extrabold text-slate-700">{title}</h3>
      {text && <p className="mt-1.5 max-w-[260px] text-[13px] font-medium leading-relaxed text-slate-400">{text}</p>}
      {action && <Button size="sm" className="mt-5" onClick={onAction}>{action}</Button>}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: any) {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-brand-950/50 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div className="relative max-h-[85%] overflow-y-auto rounded-t-[28px] bg-white p-5 pb-8 shadow-float animate-slide-up">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200" />
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-800">{title}</h3>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-500"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!checked)} className={`relative h-7 w-12 rounded-full transition ${checked ? 'bg-brand-500' : 'bg-slate-200'}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-6' : 'left-1'}`} />
    </button>
  );
}

export function Stepper({ value, onChange, min = 1, max = 5 }: any) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2">
      <button onClick={() => onChange(Math.max(min, value - 1))} className="grid h-8 w-8 place-items-center rounded-xl bg-brand-50 text-brand-600 disabled:opacity-40" disabled={value <= min}><Minus size={15} /></button>
      <span className="w-6 text-center text-[15px] font-extrabold text-slate-800">{value}</span>
      <button onClick={() => onChange(Math.min(max, value + 1))} className="grid h-8 w-8 place-items-center rounded-xl bg-brand-50 text-brand-600 disabled:opacity-40" disabled={value >= max}><Plus size={15} /></button>
    </div>
  );
}

export function OtpInput({ value, onChange, length = 6 }: { value: string; onChange: (v: string) => void; length?: number }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const chars = Array.from({ length }, (_, i) => value[i] || '');
  const setAt = (i: number, c: string) => {
    const next = chars.slice(); next[i] = c;
    onChange(next.join('').slice(0, length));
  };
  return (
    <div className="flex justify-center gap-2" onPaste={(e) => {
      const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
      if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, length - 1)]?.focus(); }
    }}>
      {chars.map((c, i) => (
        <input
          key={i} ref={(el) => { refs.current[i] = el; }} className="otp-box" inputMode="numeric" maxLength={1} value={c}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, '');
            if (d) { setAt(i, d.slice(-1)); refs.current[i + 1]?.focus(); }
            else setAt(i, '');
          }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !chars[i]) refs.current[i - 1]?.focus(); }}
        />
      ))}
    </div>
  );
}

export function usePoll(fn: () => void, ms: number, deps: any[] = []) {
  const ref = useRef(fn); ref.current = fn;
  useEffect(() => {
    ref.current();
    const t = setInterval(() => ref.current(), ms);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function useCountdown(expiresAt: number | null) {
  const [left, setLeft] = useState(expiresAt ? expiresAt - Date.now() : 0);
  useEffect(() => {
    if (!expiresAt) return;
    const t = setInterval(() => setLeft(expiresAt - Date.now()), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);
  return Math.max(0, left);
}
