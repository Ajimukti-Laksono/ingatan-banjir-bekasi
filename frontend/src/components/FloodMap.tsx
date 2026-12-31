import { useEffect } from 'react';
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import type { FloodReport } from '../types/report';
import {
  DEPTH_META,
  ROAD_CONDITION_META,
  VERIFICATION_META,
  formatRelativeTime,
} from '../utils/floodMeta';
import DepthLegend from './DepthLegend';

const BEKASI_CENTER: [number, number] = [-6.255, 107.015];

interface FloodMapProps {
  reports: FloodReport[];
  selectedReportId: string | null;
  onSelectReport: (report: FloodReport) => void;
  onOpenDetail: (report: FloodReport) => void;
}

function MapFocusHandler({
  selectedReport,
}: {
  selectedReport: FloodReport | undefined;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedReport) {
      map.flyTo([selectedReport.latitude, selectedReport.longitude], 15, {
        duration: 0.6,
      });
    }
  }, [map, selectedReport]);

  return null;
}

export default function FloodMap({
  reports,
  selectedReportId,
  onSelectReport,
  onOpenDetail,
}: FloodMapProps) {
  const selectedReport = reports.find((r) => r.id === selectedReportId);

  return (
    <div className="relative w-full h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
      <MapContainer
        center={BEKASI_CENTER}
        zoom={12}
        scrollWheelZoom
        className="w-full h-full min-h-[320px] z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapFocusHandler selectedReport={selectedReport} />

        {reports.map((report) => {
          const depth = DEPTH_META[report.depth_category];
          const road = ROAD_CONDITION_META[report.road_condition];
          const verification = VERIFICATION_META[report.verification];
          const isSelected = report.id === selectedReportId;
          const isReceded = report.status === 'receded';
          const fillColor = isReceded ? '#10B981' : depth.color;

          return (
            <CircleMarker
              key={report.id}
              center={[report.latitude, report.longitude]}
              radius={isSelected ? 13 : 9}
              pathOptions={{
                color: isSelected ? '#093440' : '#ffffff',
                weight: isSelected ? 3 : 2,
                fillColor,
                fillOpacity: isReceded ? 0.65 : 0.9,
              }}
              eventHandlers={{
                click: () => onSelectReport(report),
              }}
            >
              <Popup minWidth={240} maxWidth={300}>
                <div className="space-y-2 text-xs text-slate-700 py-0.5">
                  <div className="font-semibold text-sm text-slate-900 leading-snug">
                    {report.address_label || 'Titik Genangan Bekasi'}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full border font-medium ${depth.badgeClass}`}
                    >
                      {depth.label}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full border font-medium ${road.badgeClass}`}
                    >
                      {road.label}
                    </span>
                  </div>

                  {report.description && (
                    <p className="text-slate-600 leading-relaxed">
                      {report.description}
                    </p>
                  )}

                  {report.photos && report.photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-1 pt-1">
                      {report.photos.map((photo) => (
                        <a
                          key={photo.id}
                          href={photo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded overflow-hidden border border-slate-200 aspect-square"
                        >
                          <img
                            src={photo.url}
                            alt="Foto genangan"
                            className="w-full h-full object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span
                      className={`px-1.5 py-0.5 rounded border ${verification.badgeClass}`}
                    >
                      {verification.label}
                    </span>
                    <span>{formatRelativeTime(report.reported_at)}</span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Pelapor: {report.reporter_name || 'Warga (Anonim)'}
                    </span>
                    <span>{report.confirmations_count} konfirmasi</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenDetail(report)}
                    className="w-full mt-1 rounded-md bg-brand-teal hover:bg-brand-teal-dark text-white text-xs font-semibold py-1.5 px-2.5 transition-colors"
                  >
                    Lihat Detail & Riwayat Titik
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <div className="absolute bottom-3 left-3 z-[400] pointer-events-auto">
        <DepthLegend />
      </div>
    </div>
  );
}
