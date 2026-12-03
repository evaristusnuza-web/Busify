import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, User, ArrowLeft, ShieldCheck, Sparkles, KeyRound } from 'lucide-react';
import { Button, Input, OtpInput } from '../components/ui';
import { Logo } from '../components/brand';
import { useApp } from '../state/app';
import { useToast } from '../state/toast';
import { api } from '../lib/api';

function AuthHero({ title, subtitle, back = true }: { title: string; subtitle: string; back?: boolean }) {
  const nav = useNavigate();
  return (
    <div className="hero-gradient texture-dots relative rounded-b-[36px] px-6 pb-10 pt-5 text-white">
      <div className="texture-waves absolute inset-0 rounded-b-[36px]" />
      <div className="relative">
        <div className="flex items-center justify-between">
          {back ? (
            <button onClick={() => nav(-1)} className="grid h-10 w-10 place-items-center rounded-2xl bg-white/15"><ArrowLeft size={19} /></button>
          ) : <span />}
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-float"><Logo size={36} /></div>
        </div>
        <h1 className="mt-6 text-[26px] font-extrabold">{title}</h1>
        <p className="mt-1 text-[13px] font-semibold text-white/65">{subtitle}</p>
      </div>
    </div>
  );
}

function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-bg h-dvh">
      <div className="app-column overflow-y-auto scrollbar-hide bg-[#F3F6FC]">{children}</div>
    </div>
  );
}

export function Login() {
  const { login, meta } = useApp();
  const { toast } = useToast();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const from = loc.state?.from || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const doLogin = async (e: string, p: string) => {
    setBusy(true);
    try {
      const u = await login(e, p);
      toast(`Welcome back, ${u.name.split(' ')[0]}! 👋`, 'success');
      nav(u.verified ? from : '/verify', { replace: true, state: { from } });
    } catch (err: any) { toast(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <AuthFrame>
      <AuthHero title="Welcome back" subtitle="Sign in to book and track your trips." />
      <div className="relative z-10 -mt-5 px-5 pb-10">
        <form className="card space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); doLogin(email, password); }}>
          <Input label="Email address" type="email" placeholder="you@example.com" icon={<Mail size={17} />} value={email} onChange={(e: any) => setEmail(e.target.value)} required />
          <Input label="Password" type={show ? 'text' : 'password'} placeholder="••••••••" icon={<Lock size={17} />} value={password} onChange={(e: any) => setPassword(e.target.value)} required
            right={<button type="button" onClick={() => setShow(!show)} className="text-slate-400">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>} />
          <div className="flex justify-end">
            <Link to="/forgot" className="text-[12.5px] font-bold text-brand-500">Forgot password?</Link>
          </div>
          <Button full loading={busy} type="submit">Sign in</Button>
          {meta?.demo_account && (
            <button type="button" onClick={() => doLogin(meta.demo_account.email, meta.demo_account.password)}
              className="btn-secondary w-full px-5 py-3 text-[13px]">
              <Sparkles size={15} /> Try the demo account
            </button>
          )}
        </form>
        <p className="mt-6 text-center text-[13px] font-semibold text-slate-500">
          New to Busify? <Link to="/register" state={{ from }} className="font-extrabold text-brand-500">Create an account</Link>
        </p>
        <button onClick={() => nav('/')} className="mt-3 w-full text-center text-[12px] font-bold text-slate-400">Continue as guest →</button>
      </div>
    </AuthFrame>
  );
}

export function Register() {
  const { register } = useApp();
  const { toast } = useToast();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const from = loc.state?.from || '/';
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register({ name: f.name, email: f.email, password: f.password });
      nav('/verify', { state: { from } });
    } catch (err: any) { toast(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <AuthFrame>
      <AuthHero title="Get started today" subtitle="One account for every bus agency in Cameroon." />
      <div className="relative z-10 -mt-5 px-5 pb-10">
        <form className="card space-y-4 p-5" onSubmit={submit}>
          <Input label="Full name" placeholder="e.g. Caleb Ndifor" icon={<User size={17} />} value={f.name} onChange={set('name')} required />
          <Input label="Email address" type="email" placeholder="you@example.com" icon={<Mail size={17} />} value={f.email} onChange={set('email')} required />
          <Input label="Password" type={show ? 'text' : 'password'} placeholder="Min. 6 characters" icon={<Lock size={17} />} value={f.password} onChange={set('password')} required
            right={<button type="button" onClick={() => setShow(!show)} className="text-slate-400">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>} />
          <Button full loading={busy} type="submit">Create account</Button>
        </form>
        <p className="mt-6 text-center text-[13px] font-semibold text-slate-500">
          Already have an account? <Link to="/login" state={{ from }} className="font-extrabold text-brand-500">Sign in</Link>
        </p>
      </div>
    </AuthFrame>
  );
}

export function Verify() {
  const { user, demoOtp, setDemoOtp, verify } = useApp();
  const { toast } = useToast();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const from = loc.state?.from || '/';
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    try {
      await verify(code);
      toast('Account verified. Welcome aboard! 🎉', 'success');
      nav(from, { replace: true });
    } catch (err: any) { toast(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <AuthFrame>
      <AuthHero title="Verify your account" subtitle={`We sent a 6-digit code to ${user?.email || 'your email'}.`} />
      <div className="relative z-10 -mt-5 px-5 pb-10">
        <form className="card space-y-5 p-5" onSubmit={submit}>
          {demoOtp && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-[12.5px] font-bold text-sky-700">
              <ShieldCheck size={17} className="shrink-0" />
              Demo mode — no SMS gateway connected. Your code is <span className="rounded-lg bg-white px-2 py-0.5 font-extrabold tracking-widest">{demoOtp}</span>
            </div>
          )}
          <OtpInput value={code} onChange={setCode} />
          <Button full loading={busy} disabled={code.length !== 6} type="submit">Verify</Button>
          <button type="button" onClick={async () => {
            try { const r = await api<{ demo_otp: string }>('/auth/resend-otp', { method: 'POST' }); setDemoOtp(r.demo_otp); toast('New code sent.', 'success'); }
            catch (err: any) { toast(err.message, 'error'); }
          }} className="w-full text-center text-[12.5px] font-bold text-brand-500">Resend code</button>
        </form>
      </div>
    </AuthFrame>
  );
}

export function Forgot() {
  const { toast } = useToast();
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const request = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api<{ demo_code?: string }>('/auth/forgot', { method: 'POST', body: { email } });
      setDemoCode(r.demo_code || '');
      setStep(2);
    } catch (err: any) { toast(err.message, 'error'); }
    setBusy(false);
  };
  const reset = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      await api('/auth/reset', { method: 'POST', body: { email, code, password } });
      toast('Password updated. Sign in with your new password.', 'success');
      nav('/login', { replace: true });
    } catch (err: any) { toast(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <AuthFrame>
      <AuthHero title="Forgot password" subtitle={step === 1 ? 'Enter your email and we will send a reset code.' : 'Enter the code and choose a new password.'} />
      <div className="relative z-10 -mt-5 px-5 pb-10">
        {step === 1 ? (
          <form className="card space-y-4 p-5" onSubmit={request}>
            <Input label="Email address" type="email" placeholder="you@example.com" icon={<Mail size={17} />} value={email} onChange={(e: any) => setEmail(e.target.value)} required />
            <Button full loading={busy} type="submit">Send reset code</Button>
          </form>
        ) : (
          <form className="card space-y-5 p-5" onSubmit={reset}>
            {demoCode && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-[12.5px] font-bold text-sky-700">
                <KeyRound size={17} className="shrink-0" /> Demo reset code: <span className="rounded-lg bg-white px-2 py-0.5 font-extrabold tracking-widest">{demoCode}</span>
              </div>
            )}
            <OtpInput value={code} onChange={setCode} />
            <Input label="New password" type="password" placeholder="Min. 6 characters" icon={<Lock size={17} />} value={password} onChange={(e: any) => setPassword(e.target.value)} required />
            <Button full loading={busy} disabled={code.length !== 6} type="submit">Reset password</Button>
          </form>
        )}
      </div>
    </AuthFrame>
  );
}
