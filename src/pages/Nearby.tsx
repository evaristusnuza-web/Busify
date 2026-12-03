import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LocateFixed, Navigation, Phone, MapPin, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import type { Station } from '../lib/types';
import { cityLabel } from '../lib/format';
import { PageHeader, Spinner, Button } from '../components/ui';
import CameroonMap from '../components/CameroonMap';

const DOUALA = { lat: 4.0511, lng: 9.7679 };

export default function Nearby() {
  const nav = useNavigate();
  const [pos, setPos] = useState(DOUALA);
  const [isReal, setIsReal] = useState(false);
  const [locating, setLocating] = useState(false);
  const [stations, setStations] = useState<Station[] | null>(null);

  const load = (p: { lat: number; lng: number }) => {
    api<{ stations: Station[] }>(`/stations/nearby?lat=${p.lat}&lng=${p.lng}&limit=14`).then((r) => setStations(r.stations)).catch(() => setStations([]));
  };
  useEffect(() => { load(pos); }, []);

  const locate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (g) => {
        const p = { lat: g.coords.latitude, lng: g.coords.longitude };
        setPos(p); setIsReal(true); setLocating(false); load(p);
      },
      () => { setLocating(false); },
      { timeout: 8000 },
    );
  };

  return (
    <div className="pb-8">
      <PageHeader title="Nearby agencies" subtitle={isReal ? 'Sorted by distance from you' : 'Showing Douala — enable location for accuracy'} />
      <div className="space-y-4 px-5">
        <Button full variant={isReal ? 'secondary' : 'primary'} onClick={locate} loading={locating}>
          <LocateFixed size={17} /> {isReal ? 'Update my location' : 'Use my location'}
        </Button>

        <div className="card overflow-hidden">
          <div className="bg-gradient-to-b from-sky-50 to-brand-50 p-2">
            <CameroonMap stations={(stations || []).map((s) => ({ lat: s.lat, lng: s.lng, color: s.color }))} user={pos} />
          </div>
        </div>

        <div className="space-y-2.5">
          {stations === null ? <Spinner /> : stations.map((s, i) => (
            <div key={s.id} className="card flex items-center gap-3 p-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-[11px] font-extrabold text-white texture-diagonal" style={{ background: `linear-gradient(135deg, ${s.color}, #0A2149)` }}>{s.short}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-extrabold text-slate-800">{s.name}</p>
                <p className="truncate text-[10.5px] font-bold text-slate-400">{s.agency_name} · {cityLabel(s.city)}</p>
                <p className="mt-0.5 text-[10.5px] font-extrabold text-brand-600">{s.distance_km} km away {i === 0 && <span className="chip ml-1 bg-emerald-50 text-emerald-600">Closest</span>}</p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <a href={`tel:${s.phone}`} className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-500"><Phone size={15} /></a>
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noreferrer"
                  className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 text-white"><Navigation size={15} /></a>
              </div>
            </div>
          ))}
        </div>
        <p className="text-center text-[10.5px] font-semibold text-slate-400">Directions open in Google Maps with walking/driving navigation.</p>
      </div>
    </div>
  );
}
