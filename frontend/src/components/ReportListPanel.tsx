import { buildDirectionsUrl, type GeocodedPlace } from '../services/geocodeApi';
import type { FloodReport } from '../types/report';
import {
  DEPTH_META,
  ROAD_CONDITION_META,
  VERIFICATION_META,
  formatRelativeTime,
} from '../utils/floodMeta';

interface ReportListPanelProps {
  reports: FloodReport[];
  loading: boolean;
  error: string | null;
  selectedReportId: string | null;
  searchQuery: string;
  searchedPlace: GeocodedPlace | null;
  userLocation: [number, number] | null;
  onSelectReport: (report: FloodReport) => void;
  onOpenDetail: (report: FloodReport) => void;
}

export default function ReportListPanel({
  reports,
  loading,
  error,
  selectedReportId,
  searchQuery,
  searchedPlace,
  userLocation,
  onSelectReport,
  onOpenDetail,
}: ReportListPanelProps) {
  return (
    <aside className="flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-full">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-800">
            Daftar Laporan Genangan
          </h2>
          <p className="text-xs text-slate-500">
            Klik laporan untuk memusatkan peta
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-brand-teal/10 text-brand-teal px-2.5 py-0.5 text-xs font-semibold">
          {reports.length} titik
        </span>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {loading && (
          <div className="p-6 text-center text-xs text-slate-500">
            Memuat laporan genangan Bekasi...
          </div>
        )}

        {!loading && error && (
          <div className="p-4 m-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && reports.length === 0 && (
          <div className="p-4 m-3 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-2 text-xs">
            {searchQuery.trim() !== '' ? (
              <>
                <span className="inline-block px-2 py-0.5 rounded-full border bg-emerald-100 text-emerald-800 border-emerald-200 font-semibold">
                  Wilayah / Jalan Aman dari Laporan Banjir
                </span>
                <p className="font-semibold text-slate-900">
                  {searchedPlace ? searchedPlace.displayName : searchQuery}
                </p>
                <p className="text-slate-600">
                  Tidak ada laporan genangan aktif yang terdeteksi untuk pencarian
                  ini. Tetap perhatikan kondisi jalan di lapangan.
                </p>
                {searchedPlace && (
                  <a
                    href={buildDirectionsUrl(
                      searchedPlace.lat,
                      searchedPlace.lon,
                      userLocation,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block rounded-lg bg-brand-teal hover:bg-brand-teal-dark text-white font-semibold px-3 py-1.5 transition-colors"
                  >
                    Buka Arah Jalan
                  </a>
                )}
              </>
            ) : (
              <p className="text-center text-slate-500">
                Tidak ada laporan yang cocok dengan filter saat ini.
              </p>
            )}
          </div>
        )}

        {!loading &&
          !error &&
          reports.map((report) => {
            const depth = DEPTH_META[report.depth_category];
            const road = ROAD_CONDITION_META[report.road_condition];
            const verification = VERIFICATION_META[report.verification];
            const isSelected = report.id === selectedReportId;

            return (
              <div
                key={report.id}
                onClick={() => onSelectReport(report)}
                className={`w-full text-left p-3.5 transition-colors hover:bg-slate-50 cursor-pointer ${
                  isSelected
                    ? 'bg-teal-50/70 border-l-4 border-l-brand-teal'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <h3 className="font-display text-[13.5px] font-semibold text-slate-900 leading-snug">
                    {report.address_label || 'Titik Genangan Bekasi'}
                  </h3>
                  <span className="text-[11px] font-medium text-slate-400 shrink-0">
                    {formatRelativeTime(report.reported_at)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium ${depth.badgeClass}`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: depth.color }}
                    />
                    {depth.shortLabel}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-medium ${road.badgeClass}`}
                  >
                    {road.label}
                  </span>
                  {report.status === 'receded' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-medium bg-emerald-50 text-emerald-700 border-emerald-200">
                      Sudah surut
                    </span>
                  )}
                </div>

                {report.description && (
                  <p className="text-xs text-slate-600 line-clamp-2 mb-2">
                    {report.description}
                  </p>
                )}

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span
                    className={`px-1.5 py-0.5 rounded border ${verification.badgeClass}`}
                  >
                    {verification.label}
                  </span>
                  <div className="flex items-center gap-2">
                    {report.photos && report.photos.length > 0 && (
                      <span>{report.photos.length} foto</span>
                    )}
                    <span>{report.confirmations_count} konfirmasi</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDetail(report);
                      }}
                      className="text-brand-teal font-semibold hover:text-brand-teal-dark hover:underline"
                    >
                      Detail
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </aside>
  );
}
