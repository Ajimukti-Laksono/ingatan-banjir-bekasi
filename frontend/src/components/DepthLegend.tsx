import { useState } from 'react';
import { DEPTH_LEGEND_ORDER, DEPTH_META } from '../utils/floodMeta';

export default function DepthLegend() {
  const [openOnMobile, setOpenOnMobile] = useState(false);

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg shadow-md px-2.5 py-2 sm:px-3 sm:py-2.5 text-xs max-w-[220px]">
      <button
        type="button"
        onClick={() => setOpenOnMobile((prev) => !prev)}
        className="sm:hidden flex items-center justify-between gap-2 w-full font-semibold text-slate-800"
      >
        <span>Legenda</span>
        <span className="text-[10px] text-slate-500">
          {openOnMobile ? 'Tutup' : 'Lihat'}
        </span>
      </button>

      <div className={`${openOnMobile ? 'block mt-2' : 'hidden'} sm:block`}>
        <p className="hidden sm:block font-semibold text-slate-800 mb-1.5">
          Legenda Ketinggian Air
        </p>
        <ul className="space-y-1">
          {DEPTH_LEGEND_ORDER.map((category) => {
            const item = DEPTH_META[category];
            return (
              <li
                key={category}
                className="flex items-center gap-2 text-slate-700"
              >
                <span
                  className="inline-block w-3 h-3 rounded-full shrink-0 border border-black/15"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate">{item.label}</span>
              </li>
            );
          })}
          <li className="flex items-center gap-2 text-slate-500 pt-1 border-t border-slate-100">
            <span className="inline-block w-3 h-3 rounded-full shrink-0 bg-emerald-500 border border-black/15" />
            <span>Sudah surut</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
