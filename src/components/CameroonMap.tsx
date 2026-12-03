import React, { useId } from 'react';
import { CAMEROON_OUTLINE } from '../lib/cameroonOutline';
import { project, routeControl, MAP_W, MAP_H } from '../../shared/geo.js';
import { CITIES } from '../../shared/cities.js';

const outlinePath =
  CAMEROON_OUTLINE.map(([lng, lat], i) => {
    const p = project(lng, lat);
    return `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`;
  }).join(' ') + ' Z';

const LABELS: Record<string, { dx: number; dy: number; anchor?: string }> = {
  Douala: { dx: -7, dy: 3, anchor: 'end' },
  Yaounde: { dx: 7, dy: 3 },
  Bafoussam: { dx: -7, dy: 0, anchor: 'end' },
  Bamenda: { dx: -7, dy: -3, anchor: 'end' },
  Buea: { dx: -7, dy: -5, anchor: 'end' },
  Limbe: { dx: -7, dy: 9, anchor: 'end' },
  Kribi: { dx: 7, dy: 4 },
  Garoua: { dx: 8, dy: 3 },
  Maroua: { dx: 8, dy: 3 },
  Ngaoundere: { dx: 8, dy: 3 },
  Bertoua: { dx: 8, dy: 3 },
  Ebolowa: { dx: 7, dy: 8 },
};

export interface MapBus {
  trip_id: string; bus_no: string; from: string; to: string; status: string;
  color: string; progress: number; position: { lng: number; lat: number }; curve: number;
  speed?: number; eta_min?: number | null; agency?: string; short?: string;
}

export default function CameroonMap({
  buses = [], highlight, stations = [], user, onBusClick, selectedId, className = '',
}: {
  buses?: MapBus[];
  highlight?: { from: string; to: string; curve: number; color: string } | null;
  stations?: { lat: number; lng: number; color?: string }[];
  user?: { lat: number; lng: number } | null;
  onBusClick?: (b: MapBus) => void;
  selectedId?: string | null;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const cityPts = Object.entries(CITIES).map(([name, c]: [string, any]) => ({ name, ...project(c.lng, c.lat) }));

  const routeD = (from: string, to: string, curve: number) => {
    const a = project((CITIES as any)[from].lng, (CITIES as any)[from].lat);
    const b = project((CITIES as any)[to].lng, (CITIES as any)[to].lat);
    const c = routeControl(from, to, curve);
    const cp = project(c.lng, c.lat);
    return `M${a.x} ${a.y} Q${cp.x} ${cp.y} ${b.x} ${b.y}`;
  };

  return (
    <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className={`h-auto w-full ${className}`} role="img" aria-label="Live bus map of Cameroon">
      <defs>
        <linearGradient id={`land-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EAF1FD" />
          <stop offset="55%" stopColor="#DCE8FB" />
          <stop offset="100%" stopColor="#CBDDF8" />
        </linearGradient>
        <pattern id={`dots-${uid}`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#1D5FCC" opacity="0.10" />
        </pattern>
        <clipPath id={`clip-${uid}`}><path d={outlinePath} /></clipPath>
      </defs>

      {/* land */}
      <path d={outlinePath} fill={`url(#land-${uid})`} stroke="#9FBEF0" strokeWidth="1.6" strokeLinejoin="round" />
      <g clipPath={`url(#clip-${uid})`}>
        <rect x="0" y="0" width={MAP_W} height={MAP_H} fill={`url(#dots-${uid})`} />
        <path d={outlinePath} fill="none" stroke="#ffffff" strokeWidth="4" opacity="0.5" />
      </g>

      {/* faint routes for every live bus */}
      {buses.map((b) => (
        <path key={'r' + b.trip_id} d={routeD(b.from, b.to, b.curve)} fill="none" stroke={b.color} strokeWidth={selectedId === b.trip_id ? 0 : 1.2} opacity="0.18" strokeDasharray="3 4" />
      ))}

      {/* highlighted route */}
      {highlight && (
        <g>
          <path d={routeD(highlight.from, highlight.to, highlight.curve)} fill="none" stroke={highlight.color} strokeWidth="3" strokeLinecap="round" strokeDasharray="8 6" className="route-flow" opacity="0.85" />
          {[highlight.from, highlight.to].map((c) => {
            const p = project((CITIES as any)[c].lng, (CITIES as any)[c].lat);
            return (
              <g key={c}>
                <circle cx={p.x} cy={p.y} r="6" fill="#fff" stroke={highlight.color} strokeWidth="2.5" />
                <circle cx={p.x} cy={p.y} r="2.2" fill={highlight.color} />
              </g>
            );
          })}
        </g>
      )}

      {/* cities */}
      {cityPts.map((c) => {
        const lbl = LABELS[c.name];
        return (
          <g key={c.name}>
            <circle cx={c.x} cy={c.y} r={lbl ? 2.6 : 1.8} fill="#123A80" opacity={lbl ? 0.75 : 0.4} />
            {lbl && (
              <text x={c.x + lbl.dx} y={c.y + lbl.dy} fontSize="9.5" fontWeight="700" fill="#33507E" textAnchor={(lbl.anchor as any) || 'start'} style={{ paintOrder: 'stroke', stroke: '#EAF1FD', strokeWidth: 2.5 }}>
                {c.name === 'Yaounde' ? 'Yaoundé' : c.name === 'Ngaoundere' ? 'Ngaoundéré' : c.name}
              </text>
            )}
          </g>
        );
      })}

      {/* stations (nearby view) */}
      {stations.map((s, i) => {
        const p = project(s.lng, s.lat);
        return <circle key={i} cx={p.x} cy={p.y} r="3.4" fill={s.color || '#1D5FCC'} stroke="#fff" strokeWidth="1.4" />;
      })}

      {/* user location */}
      {user && (() => {
        const p = project(user.lng, user.lat);
        return (
          <g>
            <circle cx={p.x} cy={p.y} r="7" fill="#1D5FCC" className="bus-pulse" />
            <circle cx={p.x} cy={p.y} r="4.5" fill="#1D5FCC" stroke="#fff" strokeWidth="2" />
          </g>
        );
      })()}

      {/* buses */}
      {buses.map((b) => {
        const p = project(b.position.lng, b.position.lat);
        const sel = selectedId === b.trip_id;
        return (
          <g
            key={b.trip_id}
            style={{ transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform 1.6s linear', cursor: onBusClick ? 'pointer' : 'default' }}
            onClick={() => onBusClick?.(b)}
          >
            {b.status === 'in_transit' && <circle r="7" fill={b.color} className="bus-pulse" />}
            {sel && <circle r="13" fill="none" stroke={b.color} strokeWidth="2" strokeDasharray="3 3" />}
            <g transform="translate(-9,-7)">
              <rect width="18" height="13" rx="3.5" fill={b.color} stroke="#fff" strokeWidth="1.6" />
              <rect x="2.6" y="2.6" width="5" height="3.6" rx="1" fill="#fff" opacity="0.92" />
              <rect x="10.4" y="2.6" width="5" height="3.6" rx="1" fill="#fff" opacity="0.92" />
              <circle cx="5" cy="10.6" r="1.2" fill="#fff" opacity="0.85" />
              <circle cx="13" cy="10.6" r="1.2" fill="#fff" opacity="0.85" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
