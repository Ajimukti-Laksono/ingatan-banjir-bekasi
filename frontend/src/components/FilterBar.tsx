import type { ReportFilters } from '../types/report';

interface FilterBarProps {
  filters: ReportFilters;
  onChange: (next: ReportFilters) => void;
}

const TIME_OPTIONS = [
  { value: '6', label: '6 jam' },
  { value: '24', label: '24 jam' },
  { value: '168', label: '7 hari' },
  { value: 'all', label: 'Semua' },
];

const DEPTH_OPTIONS = [
  { value: 0, label: 'Semua ketinggian' },
  { value: 30, label: '≥ Sebetis (30 cm)' },
  { value: 50, label: '≥ Selutut (50 cm)' },
  { value: 70, label: '≥ Sepaha (70 cm)' },
  { value: 100, label: '≥ Sepinggang (100 cm)' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Aktif' },
  { value: 'all', label: 'Aktif & Surut' },
  { value: 'receded', label: 'Sudah surut' },
];

export default function FilterBar({ filters, onChange }: FilterBarProps) {
  return (
    <div className="bg-white border-b border-slate-200 px-4 py-3">
      <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Waktu:
          </span>
          {TIME_OPTIONS.map((opt) => {
            const active = filters.hours === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...filters, hours: opt.value })}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  active
                    ? 'bg-brand-teal text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-1">
          <select
            aria-label="Filter ketinggian minimum"
            value={filters.minDepth}
            onChange={(e) =>
              onChange({ ...filters, minDepth: Number(e.target.value) })
            }
            className="text-xs rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal"
          >
            {DEPTH_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter status genangan"
            value={filters.status}
            onChange={(e) => onChange({ ...filters, status: e.target.value })}
            className="text-xs rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Status: {opt.label}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder="Cari jalan atau wilayah Bekasi..."
            className="w-full sm:w-auto sm:flex-1 sm:min-w-[200px] text-xs rounded-md border border-slate-300 px-3 py-1.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
        </div>
      </div>
    </div>
  );
}
