import { useEffect, useState, type ChangeEvent } from 'react';
import {
  confirmReport,
  fetchSpotDetail,
  recedeReport,
  uploadReportPhoto,
} from '../services/reportApi';
import type {
  FloodReport,
  PhotoAuthenticityStatus,
  SpotDetail,
} from '../types/report';
import {
  DEPTH_META,
  ROAD_CONDITION_META,
  VERIFICATION_META,
  formatDurationMinutes,
  formatRelativeTime,
} from '../utils/floodMeta';
import { compressImage } from '../utils/imageCompress';

interface ReportDetailModalProps {
  report: FloodReport;
  onClose: () => void;
  onUpdated: (updated: FloodReport) => void;
}

export default function ReportDetailModal({
  report: initialReport,
  onClose,
  onUpdated,
}: ReportDetailModalProps) {
  const [report, setReport] = useState<FloodReport>(initialReport);
  const [spot, setSpot] = useState<SpotDetail | null>(null);
  const [loadingSpot, setLoadingSpot] = useState(false);

  const [confirming, setConfirming] = useState(false);
  const [receding, setReceding] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [recedePhoto, setRecedePhoto] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const AUTHENTICITY_META: Record<
    PhotoAuthenticityStatus,
    { label: string; badgeClass: string }
  > = {
    verified_camera: {
      label: 'Asli (Metadata Kamera)',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    no_exif: {
      label: 'Perlu Cek (Tanpa EXIF)',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    suspected_edited: {
      label: 'Terindikasi Edit / AI',
      badgeClass: 'bg-red-50 text-red-800 border-red-200',
    },
  };

  useEffect(() => {
    setReport(initialReport);
  }, [initialReport]);

  useEffect(() => {
    if (!report.spot_id) {
      setSpot(null);
      return;
    }

    let cancelled = false;
    setLoadingSpot(true);
    fetchSpotDetail(report.spot_id)
      .then((data) => {
        if (!cancelled) setSpot(data);
      })
      .catch(() => {
        if (!cancelled) setSpot(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingSpot(false);
      });

    return () => {
      cancelled = true;
    };
  }, [report.spot_id, report.status, report.confirmations_count]);

  const depth = DEPTH_META[report.depth_category];
  const road = ROAD_CONDITION_META[report.road_condition];
  const verification = VERIFICATION_META[report.verification];
  const durationText = formatDurationMinutes(report.duration_minutes);
  const avgDurationText = formatDurationMinutes(spot?.avg_duration_minutes);
  const otherReportPhotos =
    spot?.reports
      .filter((item) => item.id !== report.id && item.photos && item.photos.length > 0)
      .flatMap((item) =>
        (item.photos ?? []).map((photo) => ({
          photo,
          reporterName: item.reporter_name || 'Warga (Anonim)',
          reportedAt: item.reported_at,
        })),
      ) ?? [];

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/?report=${report.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback(`Tautan laporan: ${shareUrl}`);
    }
  };

  const handleConfirm = async () => {
    setConfirming(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await confirmReport(report.id);
      setReport(updated);
      onUpdated(updated);
      setFeedback('Terima kasih! Konfirmasi Anda telah dicatat.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengonfirmasi laporan.',
      );
    } finally {
      setConfirming(false);
    }
  };

  const handleAddProofPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    setError(null);
    setFeedback(null);
    try {
      const prepared = await compressImage(file);
      const res = await uploadReportPhoto(report.id, prepared);
      setReport(res.report);
      onUpdated(res.report);
      setFeedback(`Identifikasi foto: ${res.message}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengunggah bukti foto.',
      );
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleRecedePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file);
    setRecedePhoto(compressed);
  };

  const handleRecede = async () => {
    setReceding(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await recedeReport(report.id, recedePhoto);
      setReport(updated);
      setRecedePhoto(null);
      onUpdated(updated);
      setFeedback('Status titik berhasil diperbarui menjadi sudah surut.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menandai sudah surut.',
      );
    } finally {
      setReceding(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="bg-brand-teal text-white px-5 py-3.5 border-b-2 border-brand-gold flex items-start justify-between gap-3">
          <div>
            <h2 id="detail-modal-title" className="font-display text-base font-bold leading-snug">
              {report.address_label || 'Detail Titik Genangan'}
            </h2>
            <p className="text-xs text-brand-gold-light">
              Dilaporkan {formatRelativeTime(report.reported_at)} ·{' '}
              <span className="font-mono">
                {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1 text-xs font-medium text-white"
            >
              {copied ? 'Tersalin' : 'Salin Tautan'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-2.5 py-1 text-sm text-white/80 hover:text-white hover:bg-white/10"
              aria-label="Tutup detail"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
          {feedback && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs text-emerald-800">
              {feedback}
            </div>
          )}
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-medium ${depth.badgeClass}`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: depth.color }}
                />
                {depth.label}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full border font-medium ${road.badgeClass}`}
              >
                {road.label}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full border font-medium ${verification.badgeClass}`}
              >
                {verification.label}
              </span>
              {report.status === 'receded' ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full border font-medium bg-emerald-100 text-emerald-800 border-emerald-200">
                  Sudah surut{durationText ? ` (${durationText})` : ''}
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full border font-medium bg-amber-50 text-amber-800 border-amber-200">
                  Masih tergenang
                </span>
              )}
            </div>

            {report.description && (
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-3 border border-slate-200">
                {report.description}
              </p>
            )}

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-800">
                  Bukti Foto & Identifikasi Keaslian
                </h3>
                {(!report.photos || report.photos.length < 3) && (
                  <label className="px-2.5 py-1 rounded-md border border-brand-teal/30 bg-teal-50/70 hover:bg-teal-100 text-[11px] font-semibold text-brand-teal cursor-pointer">
                    {uploadingPhoto ? 'Memeriksa...' : '+ Tambah Bukti Foto'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAddProofPhoto}
                      disabled={uploadingPhoto}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {report.photos && report.photos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {report.photos.map((photo) => {
                    const authStatus = photo.authenticity_status ?? 'no_exif';
                    const authMeta = AUTHENTICITY_META[authStatus];
                    return (
                      <div
                        key={photo.id}
                        className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50 flex flex-col"
                      >
                        <a
                          href={photo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block aspect-video bg-slate-100"
                        >
                          <img
                            src={photo.url}
                            alt="Bukti foto genangan"
                            className="w-full h-full object-cover"
                          />
                        </a>
                        <div className="p-2 space-y-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-semibold ${authMeta.badgeClass}`}
                          >
                            {authMeta.label}
                          </span>
                          {photo.authenticity_note && (
                            <p className="text-[10px] text-slate-600 leading-snug">
                              {photo.authenticity_note}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Belum ada bukti foto pada laporan ini. Unggah foto untuk
                  pemeriksaan metadata keaslian otomatis.
                </p>
              )}

              {otherReportPhotos.length > 0 && (
                <div className="pt-2.5 border-t border-slate-200 space-y-2">
                  <p className="text-[11px] font-semibold text-slate-700">
                    Foto dari Pelapor Lain di Titik Ini ({otherReportPhotos.length})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {otherReportPhotos.map(({ photo, reporterName, reportedAt }) => {
                      const authStatus = photo.authenticity_status ?? 'no_exif';
                      const authMeta = AUTHENTICITY_META[authStatus];
                      return (
                        <div
                          key={photo.id}
                          className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50 flex flex-col"
                        >
                          <a
                            href={photo.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block aspect-video bg-slate-100"
                          >
                            <img
                              src={photo.url}
                              alt={`Foto dari ${reporterName}`}
                              className="w-full h-full object-cover"
                            />
                          </a>
                          <div className="p-2 space-y-1">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-semibold ${authMeta.badgeClass}`}
                            >
                              {authMeta.label}
                            </span>
                            <p className="text-[10px] text-slate-500">
                              {reporterName} · {formatRelativeTime(reportedAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Pelapor: {report.reporter_name || 'Warga (Anonim)'}</span>
              <span>{report.confirmations_count} konfirmasi warga</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
            <p className="text-xs font-semibold text-slate-800">
              Verifikasi & Pembaruan Status Warga
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleConfirm}
                disabled={confirming}
                className="px-3.5 py-2 rounded-lg bg-brand-teal hover:bg-brand-teal-dark text-white text-xs font-semibold disabled:opacity-60"
              >
                {confirming
                  ? 'Mengirim...'
                  : `Saya juga melihat ini (${report.confirmations_count})`}
              </button>

              {report.status === 'active' && (
                <>
                  <label className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-100 cursor-pointer">
                    {recedePhoto ? recedePhoto.name : '+ Foto Surut (opsional)'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleRecedePhotoChange}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleRecede}
                    disabled={receding}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {receding ? 'Menyimpan...' : 'Tandai Sudah Surut'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Riwayat Titik & Statistik (Radius 75 m)
            </h3>

            {loadingSpot && (
              <p className="text-xs text-slate-500">Memuat riwayat titik...</p>
            )}

            {!loadingSpot && spot && (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                    <div className="text-base font-bold text-brand-teal">
                      {spot.total_reports}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Total Kejadian
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                    <div className="text-base font-bold text-amber-600">
                      ±{spot.max_depth_cm} cm
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Maks. Tercatat
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                    <div className="text-base font-bold text-emerald-700">
                      {avgDurationText || 'Belum ada'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Rata-rata Surut
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {spot.reports.map((item) => {
                    const itemDepth = DEPTH_META[item.depth_category];
                    return (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 font-medium text-slate-800">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: itemDepth.color }}
                            />
                            <span>{itemDepth.label}</span>
                            {item.status === 'receded' && (
                              <span className="text-emerald-700 font-semibold">
                                · Sudah surut
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-slate-600">{item.description}</p>
                          )}
                          {item.photos && item.photos.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {item.photos.map((photo) => (
                                <a
                                  key={photo.id}
                                  href={photo.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block w-14 h-10 rounded overflow-hidden border border-slate-200"
                                >
                                  <img
                                    src={photo.url}
                                    alt="Foto laporan"
                                    className="w-full h-full object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatRelativeTime(item.reported_at)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
