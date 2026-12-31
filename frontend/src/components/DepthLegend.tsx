import { DEPTH_LEGEND_ORDER, DEPTH_META } from '../utils/floodMeta';

export default function DepthLegend() {
  return (
    <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg shadow-md px-3 py-2.5 text-xs max-w-[230px]">
      <p className="font-semibold text-slate-800 mb-1.5">
        Legenda Ketinggian Air
      </p>
      <ul className="space-y-1">
        {DEPTH_LEGEND_ORDER.map((category) => {
          const item = DEPTH_META[category];
          return (
            <li key={category} className="flex items-center gap-2 text-slate-700">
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
  );
}
