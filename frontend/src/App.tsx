import { useCallback, useEffect, useState } from 'react';
import AdminDashboardModal from './components/AdminDashboardModal';
import FilterBar from './components/FilterBar';
import FloodMap from './components/FloodMap';
import ReportDetailModal from './components/ReportDetailModal';
import ReportFormModal from './components/ReportFormModal';
import ReportListPanel from './components/ReportListPanel';
import WeatherWidget from './components/WeatherWidget';
import { getCsvExportUrl } from './services/adminApi';
import {
  searchBekasiLocation,
  type GeocodedPlace,
} from './services/geocodeApi';
import { fetchReportDetail, fetchReports } from './services/reportApi';
import type { FloodReport, ReportFilters } from './types/report';

export default function App() {
  const [filters, setFilters] = useState<ReportFilters>({
    hours: '24',
    minDepth: 0,
    status: 'active',
    query: '',
  });
  const [reports, setReports] = useState<FloodReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [focusTarget, setFocusTarget] = useState<[number, number] | null>(null);
  const [locatingUser, setLocatingUser] = useState(false);
  const [searchedPlace, setSearchedPlace] = useState<GeocodedPlace | null>(null);
  const [detailReport, setDetailReport] = useState<FloodReport | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedReportId = params.get('report');
    if (sharedReportId) {
      fetchReportDetail(sharedReportId)
        .then((report) => {
          setDetailReport(report);
          setSelectedReportId(report.id);
        })
        .catch(() => {
          // Ignore invalid or hidden shared report ID
        });
    }
  }, []);

  const handleLocateUser = useCallback(() => {
    if (!navigator.geolocation) return;
    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [
          pos.coords.latitude,
          pos.coords.longitude,
        ];
        setUserLocation(coords);
        setFocusTarget(coords);
        setLocatingUser(false);
      },
      () => {
        setLocatingUser(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        },
        () => {
          // Ignore silent initial geolocation rejection
        },
        { timeout: 6000 },
      );
    }
  }, []);

  useEffect(() => {
    const query = filters.query.trim();
    if (loading || reports.length > 0 || query.length < 3) {
      setSearchedPlace(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchBekasiLocation(query, controller.signal)
        .then((place) => setSearchedPlace(place))
        .catch(() => setSearchedPlace(null));
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loading, reports.length, filters.query]);

  const openReportDetail = (report: FloodReport) => {
    setSelectedReportId(report.id);
    setDetailReport(report);
    const url = new URL(window.location.href);
    url.searchParams.set('report', report.id);
    window.history.replaceState({}, '', url.toString());
  };

  const closeReportDetail = () => {
    setDetailReport(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('report');
    window.history.replaceState({}, '', url.toString());
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    const timer = window.setTimeout(() => {
      fetchReports(filters, controller.signal)
        .then((data) => {
          setReports(data);
          setError(null);
        })
        .catch((err: Error) => {
          if (err.name !== 'AbortError') {
            setError(err.message);
          }
        })
        .finally(() => setLoading(false));
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, refreshTick]);

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-100">
      <header className="relative overflow-hidden bg-white text-slate-900 shadow-md border-b-4 border-brand-gold shrink-0">
        {/* Layered water waves matching the logo gradient */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-[108%] -left-[4%] h-14 sm:h-16 pointer-events-none select-none"
        >
          <defs>
            <linearGradient id="headerWaveLight" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6EC1E4" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#6EC1E4" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id="headerWaveDeep" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0077C8" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#0284C7" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#0F4C5C" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <path
            className="animate-header-wave-reverse"
            fill="url(#headerWaveLight)"
            d="M0,44 C180,82 360,12 540,48 C720,84 900,16 1080,46 C1260,76 1350,34 1440,48 L1440,120 L0,120 Z"
          />
          <path
            className="animate-header-wave"
            fill="url(#headerWaveDeep)"
            d="M0,66 C200,28 400,96 600,62 C800,28 1000,92 1200,58 C1320,38 1390,64 1440,70 L1440,120 L0,120 Z"
          />
        </svg>

        <div className="relative z-10 max-w-[1600px] mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="group flex items-center gap-2.5 sm:gap-3">
            <div className="relative flex items-center justify-center w-11 h-11 sm:w-[52px] sm:h-[52px] shrink-0">
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 w-11 h-3 rounded-full border border-[#38BDF8]/85 bg-[#7DD3FC]/15 animate-logo-splash pointer-events-none"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-0 w-7 h-2 rounded-full border border-white/90 animate-logo-splash-inner pointer-events-none"
              />
              <img
                src="/logo-icon.png"
                alt="Logo Ingatan Banjir Bekasi"
                className="w-11 h-11 sm:w-[52px] sm:h-[52px] object-contain animate-logo-drop drop-shadow-[0_2px_6px_rgba(15,76,92,0.28)] transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_12px_rgba(227,178,60,0.65)]"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl font-extrabold tracking-tight text-brand-gold title-navy-outline truncate">
                Ingatan Banjir Bekasi
              </h1>
              <p className="text-[11px] sm:text-xs font-medium text-[#0F4C5C] truncate">
                Peta arsip genangan warga Kota & Kabupaten Bekasi
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <a
              href={getCsvExportUrl()}
              className="inline-flex items-center rounded-lg border border-brand-teal/25 bg-white/90 hover:bg-slate-100 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold text-brand-teal shadow-xs transition-colors"
            >
              Unduh CSV
            </a>
            <button
              type="button"
              onClick={() => setShowAdminModal(true)}
              className="inline-flex items-center rounded-lg border border-brand-teal/25 bg-white/90 hover:bg-slate-100 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold text-brand-teal shadow-xs transition-colors"
            >
              Moderator
            </button>
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-gold hover:bg-brand-gold-light px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-brand-teal-dark shadow-sm transition-colors"
            >
              + Laporkan Genangan
            </button>
          </div>
        </div>
      </header>

      {successBanner && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 text-xs text-emerald-900 flex items-center justify-between">
          <span>{successBanner}</span>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="font-semibold underline ml-3"
          >
            Tutup
          </button>
        </div>
      )}

      <FilterBar filters={filters} onChange={setFilters} />

      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 flex flex-col lg:flex-row gap-3 sm:gap-4 min-h-0">
        <div className="w-full lg:flex-1 h-[340px] sm:h-[420px] lg:h-full min-h-[320px]">
          <FloodMap
            reports={reports}
            selectedReportId={selectedReportId}
            userLocation={userLocation}
            focusTarget={focusTarget}
            locatingUser={locatingUser}
            searchedPlace={searchedPlace}
            onLocateUser={handleLocateUser}
            onSelectReport={(report) => setSelectedReportId(report.id)}
            onOpenDetail={openReportDetail}
          />
        </div>

        <div className="w-full lg:w-[400px] xl:w-[430px] lg:h-full shrink-0 flex flex-col gap-3 min-h-0">
          <WeatherWidget />
          <div className="max-h-[460px] lg:max-h-none lg:flex-1 min-h-0">
            <ReportListPanel
              reports={reports}
              loading={loading}
              error={error}
              selectedReportId={selectedReportId}
              searchQuery={filters.query}
              searchedPlace={searchedPlace}
              userLocation={userLocation}
              onSelectReport={(report) => setSelectedReportId(report.id)}
              onOpenDetail={openReportDetail}
            />
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500 text-center shrink-0">
        Pengingat keselamatan: Jangan menerobos arus deras. Data ini adalah
        arsip komunitas, bukan peringatan dini resmi (BMKG/BPBD).
      </footer>

      {showReportModal && (
        <ReportFormModal
          onClose={() => setShowReportModal(false)}
          onCreated={(created) => {
            setShowReportModal(false);
            setReports((prev) => [created, ...prev]);
            setSelectedReportId(created.id);
            setSuccessBanner(
              'Laporan berhasil dikirim dan langsung tampil di peta dengan label "Belum terverifikasi".',
            );
          }}
        />
      )}

      {detailReport && (
        <ReportDetailModal
          report={detailReport}
          onClose={closeReportDetail}
          onUpdated={(updated) => {
            setDetailReport(updated);
            setReports((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item)),
            );
          }}
        />
      )}

      {showAdminModal && (
        <AdminDashboardModal
          onClose={() => setShowAdminModal(false)}
          onChanged={triggerRefresh}
        />
      )}
    </div>
  );
}
