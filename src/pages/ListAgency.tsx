import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, Phone, Mail, MapPin, FileText } from 'lucide-react';
import { api } from '../lib/api';
import { PageHeader, Button, Input, Select } from '../components/ui';
import { useApp } from '../state/app';
import { useToast } from '../state/toast';
import { cityLabel } from '../lib/format';

export default function ListAgency() {
  const nav = useNavigate();
  const { meta } = useApp();
  const { toast } = useToast();
  const [f, setF] = useState({ name: '', city: 'Douala', phone: '', email: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await api('/agency-applications', { method: 'POST', body: f }); setDone(true); }
    catch (err: any) { toast(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <div className="pb-10">
      <PageHeader title="List your agency" subtitle="Reach thousands of travellers daily" />
      <div className="px-5">
        {done ? (
          <div className="card flex flex-col items-center p-8 text-center animate-slide-up">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-500 text-white"><CheckCircle2 size={30} /></span>
            <h2 className="mt-4 text-[17px] font-extrabold text-slate-800">Application received!</h2>
            <p className="mt-2 text-[12.5px] font-semibold leading-relaxed text-slate-500">Our partnerships team will call {f.phone} within 48h to set up your agency page, timetables and Campay payouts.</p>
            <Button className="mt-6" onClick={() => nav('/agencies')}>Back to agencies</Button>
          </div>
        ) : (
          <>
            <div className="hero-gradient-soft texture-waves mb-4 rounded-3xl p-5 text-white">
              <p className="text-[14px] font-extrabold">Why join Busify?</p>
              <ul className="mt-2 space-y-1.5 text-[12px] font-semibold text-white/80">
                <li>✓ Your own online agency page & digital timetable</li>
                <li>✓ Seat inventory with zero double bookings</li>
                <li>✓ MoMo payments settled via Campay</li>
                <li>✓ Live bus tracking & luggage manifests</li>
              </ul>
            </div>
            <form className="card space-y-3.5 p-5" onSubmit={submit}>
              <Input label="Agency name" icon={<Building2 size={16} />} value={f.name} onChange={(e: any) => setF({ ...f, name: e.target.value })} required placeholder="e.g. Star Express Voyages" />
              <Select label="Main city" icon={<MapPin size={16} />} value={f.city} onChange={(e: any) => setF({ ...f, city: e.target.value })}>
                {Object.keys(meta?.cities || {}).map((c) => <option key={c} value={c}>{cityLabel(c)}</option>)}
              </Select>
              <Input label="Phone" type="tel" icon={<Phone size={16} />} value={f.phone} onChange={(e: any) => setF({ ...f, phone: e.target.value })} required placeholder="6XX XXX XXX" />
              <Input label="Email" type="email" icon={<Mail size={16} />} value={f.email} onChange={(e: any) => setF({ ...f, email: e.target.value })} placeholder="agency@example.cm" />
              <div>
                <label className="label">Tell us about your fleet & routes</label>
                <textarea className="input min-h-[90px] resize-none" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. 8 VIP buses, Douala–Bafoussam daily…" />
              </div>
              <Button full loading={busy} type="submit">Submit application</Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
