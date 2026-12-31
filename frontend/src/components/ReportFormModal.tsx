import { useState, type ChangeEvent, type FormEvent } from 'react';
import { createReport } from '../services/reportApi';
import type {
  DepthCategory,
  FloodReport,
  RoadCondition,
} from '../types/report';
import {
  DEPTH_LEGEND_ORDER,
  DEPTH_META,
  ROAD_CONDITION_META,
} from '../utils/floodMeta';
import { compressImage } from '../utils/imageCompress';
import LocationPickerMap from './LocationPickerMap';

interface ReportFormModalProps {
  onClose: () => void;
  onCreated: (report: FloodReport) => void;
}

interface PhotoPreview {
  file: File;
  previewUrl: string;
}

const DEFAULT_LAT = -6.2455;
const DEFAULT_LNG = 106.9925;

export default function ReportFormModal({
  onClose,
  onCreated,
}: ReportFormModalProps) {
  const [latitude, setLatitude] = useState(DEFAULT_LAT);
  const [longitude, setLongitude] = useState(DEFAULT_LNG);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);

  const [addressLabel, setAddressLabel] = useState('');
  const [depthCategory, setDepthCategory] = useState<DepthCategory>('calf');
  const [roadCondition, setRoadCondition] =
    useState<RoadCondition>('passable_motorcycle');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [photos, setPhotos] = useState<PhotoPreview[]>([]);
  const [compressing, setCompressing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsMessage('Browser tidak mendukung GPS. Silakan geser pin di peta.');
      return;
    }

    setGpsLoading(true);
    setGpsMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setGpsMessage('Lokasi GPS berhasil diambil. Anda tetap bisa menggeser pin.');
        setGpsLoading(false);
      },
      () => {
        setGpsMessage(
          'Izin lokasi ditolak atau gagal. Klik peta atau geser pin secara manual.',
        );
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;

    const remainingSlots = 3 - photos.length;
    if (remainingSlots <= 0) {
      setError('Maksimal 3 foto per laporan.');
      return;
    }

    setCompressing(true);
    setError(null);
    try {
      const toProcess = selected.slice(0, remainingSlots);
      const compressed = await Promise.all(
        toProcess.map(async (file) => {
          const cleanFile = await compressImage(file);
          return {
            file: cleanFile,
            previewUrl: URL.createObjectURL(cleanFile),
          };
        }),
      );
      setPhotos((prev) => [...prev, ...compressed]);
    } catch {
      setError('Gagal memproses foto. Pastikan file berupa gambar JPG/PNG/WebP.');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const created = await createReport({
        latitude,
        longitude,
        address_label: addressLabel,
        depth_category: depthCategory,
        road_condition: roadCondition,
        description,
        reporter_name: reporterName,
        photos: photos.map((p) => p.file),
      });

      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      onCreated(created);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengirim laporan genangan.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="bg-brand-teal text-white px-5 py-3.5 border-b-2 border-brand-gold flex items-center justify-between">
          <div>
            <h2 id="report-modal-title" className="font-display text-base font-bold">
              Laporkan Genangan Banjir
            </h2>
            <p className="text-xs text-brand-gold-light">
              Tanpa login · Laporan langsung tampil di peta Bekasi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm text-white/80 hover:text-white hover:bg-white/10"
            aria-label="Tutup form laporan"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4 text-sm"
        >
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="font-semibold text-slate-800 text-xs">
                1. Lokasi Genangan (klik peta atau geser pin)
              </label>
              <button
                type="button"
                onClick={handleUseGps}
                disabled={gpsLoading}
                className="text-xs font-medium px-2.5 py-1 rounded-md bg-teal-50 text-brand-teal border border-teal-200 hover:bg-teal-100 disabled:opacity-60"
              >
                {gpsLoading ? 'Mengambil GPS...' : 'Gunakan GPS Saya'}
              </button>
            </div>

            <LocationPickerMap
              latitude={latitude}
              longitude={longitude}
              onChange={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
            />

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-mono">
                Koordinat: {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </span>
              {gpsMessage && (
                <span className="text-brand-teal font-medium">{gpsMessage}</span>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="address_label"
              className="block text-xs font-semibold text-slate-800 mb-1"
            >
              Nama Jalan / Perumahan / Patokan (opsional)
            </label>
            <input
              id="address_label"
              type="text"
              value={addressLabel}
              onChange={(e) => setAddressLabel(e.target.value)}
              placeholder="Contoh: Jl. KH. Noer Ali depan BCP"
              maxLength={255}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-800 mb-1.5">
              2. Perkiraan Ketinggian Air *
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEPTH_LEGEND_ORDER.map((cat) => {
                const item = DEPTH_META[cat];
                const selected = depthCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setDepthCategory(cat)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                      selected
                        ? 'border-brand-teal bg-teal-50 font-semibold text-brand-teal-dark ring-1 ring-brand-teal'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="leading-tight">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-800 mb-1.5">
              3. Kondisi Jalan *
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(ROAD_CONDITION_META) as RoadCondition[]).map(
                (cond) => {
                  const selected = roadCondition === cond;
                  return (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => setRoadCondition(cond)}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        selected
                          ? 'border-brand-teal bg-teal-50 font-semibold text-brand-teal-dark ring-1 ring-brand-teal'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {ROAD_CONDITION_META[cond].label}
                    </button>
                  );
                },
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              4. Foto Kondisi Genangan (opsional, maks 3 foto)
            </label>
            <p className="text-[11px] text-slate-500 mb-2">
              Foto otomatis dikompresi & metadata EXIF dihapus. Utamakan
              memotret genangan/jalan, hindari wajah atau plat nomor.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {photos.map((photo, idx) => (
                <div
                  key={photo.previewUrl}
                  className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200"
                >
                  <img
                    src={photo.previewUrl}
                    alt={`Pratinjau foto ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white text-[10px] flex items-center justify-center"
                    aria-label="Hapus foto"
                  >
                    ✕
                  </button>
                </div>
              ))}

              {photos.length < 3 && (
                <label className="w-20 h-20 rounded-lg border-2 border-dashed border-slate-300 hover:border-brand-teal flex flex-col items-center justify-center text-[11px] text-slate-500 cursor-pointer">
                  <span>{compressing ? '...' : '+ Foto'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handlePhotoChange}
                    disabled={compressing}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="description"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                Keterangan Singkat (opsional)
              </label>
              <textarea
                id="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                placeholder="Misal: Air mulai naik sejak pukul 14.00, macet."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
            </div>

            <div>
              <label
                htmlFor="reporter_name"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                Nama Pelapor (opsional)
              </label>
              <input
                id="reporter_name"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                maxLength={100}
                placeholder="Kosongkan untuk kirim anonim"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="px-5 py-2 rounded-lg bg-brand-teal hover:bg-brand-teal-dark text-white text-xs font-semibold shadow-sm disabled:opacity-60"
            >
              {submitting ? 'Mengirim...' : 'Kirim Laporan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
