import React from 'react';
import { LifeBuoy } from 'lucide-react';
import type { Seat, SeatLayout } from '../lib/types';

export default function SeatMap({ layout, seats, selected, onToggle }: {
  layout: SeatLayout; seats: Seat[]; selected: number[]; onToggle: (no: number) => void;
}) {
  const [left, right] = layout.cols;
  const perRow = left + right;
  const rows: Seat[][] = [];
  for (let r = 0; r < layout.rows; r++) rows.push(seats.slice(r * perRow, (r + 1) * perRow));

  const seatCls = (s: Seat) => {
    if (selected.includes(s.no)) return 'bg-brand-500 border-brand-500 text-white shadow-float';
    if (s.status === 'booked') return 'bg-slate-200 border-slate-200 text-slate-400 cursor-not-allowed';
    if (s.status === 'held' || s.status === 'mine') return 'bg-amber-100 border-amber-300 text-amber-500 cursor-not-allowed';
    return 'bg-white border-brand-200 text-brand-600 hover:border-brand-400 hover:bg-brand-50';
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[10.5px] font-bold text-slate-500">
        <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded border-2 border-brand-200 bg-white" /> Available</span>
        <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-brand-500" /> Selected</span>
        <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-slate-200" /> Booked</span>
        <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded border-2 border-amber-300 bg-amber-100" /> On hold</span>
      </div>

      <div className="mx-auto max-w-[300px] rounded-[30px] border-2 border-brand-100 bg-brand-50/50 p-4 texture-dots-blue">
        {/* driver row */}
        <div className="mb-3 flex items-center justify-between border-b-2 border-dashed border-brand-100 pb-3 px-1">
          <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
            <LifeBuoy size={20} className="text-brand-300" /> Driver
          </span>
          <span className="rounded-lg bg-brand-100 px-2 py-1 text-[9px] font-extrabold uppercase tracking-widest text-brand-500">Door</span>
        </div>
        <div className="flex flex-col gap-2">
          {rows.map((row, ri) => (
            <div key={ri} className="flex items-center justify-center gap-2">
              {row.slice(0, left).map((s) => (
                <button key={s.no} disabled={s.status !== 'available'} onClick={() => onToggle(s.no)}
                  className={`relative grid h-10 w-10 place-items-center rounded-xl border-2 text-[12px] font-extrabold transition active:scale-95 ${seatCls(s)}`}>
                  <span className={`absolute inset-x-1.5 top-0.5 h-1 rounded-b ${selected.includes(s.no) ? 'bg-white/30' : s.status === 'available' ? 'bg-brand-100' : 'bg-black/5'}`} />
                  {s.no}
                </button>
              ))}
              <span className="w-6 text-center text-[9px] font-bold text-slate-300">{ri + 1}</span>
              {row.slice(left).map((s) => (
                <button key={s.no} disabled={s.status !== 'available'} onClick={() => onToggle(s.no)}
                  className={`relative grid h-10 w-10 place-items-center rounded-xl border-2 text-[12px] font-extrabold transition active:scale-95 ${seatCls(s)}`}>
                  <span className={`absolute inset-x-1.5 top-0.5 h-1 rounded-b ${selected.includes(s.no) ? 'bg-white/30' : s.status === 'available' ? 'bg-brand-100' : 'bg-black/5'}`} />
                  {s.no}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
