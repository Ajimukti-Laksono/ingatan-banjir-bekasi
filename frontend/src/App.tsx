import { useEffect, useState } from 'react';
import FilterBar from './components/FilterBar';
import FloodMap from './components/FloodMap';
import ReportDetailModal from './components/ReportDetailModal';
import ReportFormModal from './components/ReportFormModal';
import ReportListPanel from './components/ReportListPanel';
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
  const [detailReport, setDetailReport] = useState<FloodReport | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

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
  }, [filters]);

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-100">
      <header className="bg-brand-teal text-white shadow-md border-b-4 border-brand-gold shrink-0">
        <div className="max-w-[1600px] mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">
              Ingatan Banjir Bekasi
            </h1>
            <p className="text-xs text-brand-gold-light">
              Peta arsip genangan warga Kota & Kabupaten Bekasi
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gold hover:bg-brand-gold-light px-3.5 py-2 text-xs sm:text-sm font-semibold text-brand-teal-dark shadow-sm transition-colors"
          >
            + Laporkan Genangan
          </button>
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

      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 flex flex-col lg:flex-row gap-4 min-h-0">
        <div className="flex-1 h-[420px] lg:h-full min-h-[380px]">
          <FloodMap
            reports={reports}
            selectedReportId={selectedReportId}
            onSelectReport={(report) => setSelectedReportId(report.id)}
            onOpenDetail={openReportDetail}
          />
        </div>

        <div className="w-full lg:w-[400px] xl:w-[430px] h-[440px] lg:h-full shrink-0">
          <ReportListPanel
            reports={reports}
            loading={loading}
            error={error}
            selectedReportId={selectedReportId}
            onSelectReport={(report) => setSelectedReportId(report.id)}
            onOpenDetail={openReportDetail}
          />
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
    </div>
  );
}
