import { useEffect } from 'react';
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import {
  buildDirectionsUrl,
  haversineKm,
  type GeocodedPlace,
} from '../services/geocodeApi';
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
  userLocation: [number, number] | null;
  focusTarget: [number, number] | null;
  locatingUser: boolean;
  searchedPlace: GeocodedPlace | null;
  onLocateUser: () => void;
  onSelectReport: (report: FloodReport) => void;
  onOpenDetail: (report: FloodReport) => void;
}

function MapFocusHandler({
  selectedReport,
  focusTarget,
  searchedPlace,
}: {
  selectedReport: FloodReport | undefined;
  focusTarget: [number, number] | null;
  searchedPlace: GeocodedPlace | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedReport) {
      map.flyTo([selectedReport.latitude, selectedReport.longitude], 15, {
        duration: 0.6,
      });
    }
  }, [map, selectedReport]);

  useEffect(() => {
    if (focusTarget) {
      map.flyTo(focusTarget, 15, { duration: 0.6 });
    }
  }, [map, focusTarget]);

  useEffect(() => {
    if (searchedPlace) {
      map.flyTo([searchedPlace.lat, searchedPlace.lon], 15, { duration: 0.6 });
    }
  }, [map, searchedPlace]);

  return null;
}

export default function FloodMap({
  reports,
  selectedReportId,
  userLocation,
  focusTarget,
  locatingUser,
  searchedPlace,
  onLocateUser,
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

        <MapFocusHandler
          selectedReport={selectedReport}
          focusTarget={focusTarget}
          searchedPlace={searchedPlace}
        />

        {userLocation && (
          <>
            <CircleMarker
              center={userLocation}
              radius={16}
              pathOptions={{
                color: '#2563EB',
                weight: 1,
                fillColor: '#3B82F6',
                fillOpacity: 0.18,
              }}
            />
            <CircleMarker
              center={userLocation}
              radius={7}
              pathOptions={{
                color: '#ffffff',
                weight: 2.5,
                fillColor: '#2563EB',
                fillOpacity: 1,
              }}
            >
              <Popup>
                <div className="text-xs font-semibold text-slate-800">
                  Lokasi Anda saat ini
                </div>
              </Popup>
            </CircleMarker>
          </>
        )}

        {searchedPlace && reports.length === 0 && (
          <>
            {userLocation && (
              <Polyline
                positions={[
                  userLocation,
                  [searchedPlace.lat, searchedPlace.lon],
                ]}
                pathOptions={{
                  color: '#0F4C5C',
                  weight: 3,
                  dashArray: '6, 8',
                  opacity: 0.85,
                }}
              />
            )}
            <CircleMarker
              center={[searchedPlace.lat, searchedPlace.lon]}
              radius={11}
              pathOptions={{
                color: '#ffffff',
                weight: 2.5,
                fillColor: '#10B981',
                fillOpacity: 0.95,
              }}
            >
              <Popup minWidth={230} maxWidth={290}>
                <div className="space-y-2 text-xs text-slate-700 py-0.5">
                  <span className="inline-block px-2 py-0.5 rounded-full border bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold">
                    Aman dari laporan banjir
                  </span>
                  <div className="font-semibold text-slate-900 leading-snug">
                    {searchedPlace.displayName}
                  </div>
                  <p className="text-slate-600">
                    Tidak ada laporan genangan aktif di area ini.
                    {userLocation &&
                      ` Jarak ±${haversineKm(
                        userLocation[0],
                        userLocation[1],
                        searchedPlace.lat,
                        searchedPlace.lon,
                      ).toFixed(1)} km dari lokasi Anda.`}
                  </p>
                  <a
                    href={buildDirectionsUrl(
                      searchedPlace.lat,
                      searchedPlace.lon,
                      userLocation,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-center rounded-md bg-brand-teal hover:bg-brand-teal-dark text-white text-xs font-semibold py-1.5 px-2.5 transition-colors"
                  >
                    Buka Arah Jalan
                  </a>
                </div>
              </Popup>
            </CircleMarker>
          </>
        )}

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

      <div className="absolute top-3 right-3 z-[400] pointer-events-auto">
        <button
          type="button"
          onClick={onLocateUser}
          disabled={locatingUser}
          className="rounded-lg bg-white/95 hover:bg-white border border-slate-300 shadow-md px-3 py-1.5 text-xs font-semibold text-brand-teal transition-colors disabled:opacity-60"
        >
          {locatingUser ? 'Mencari GPS...' : 'Lokasi Saya'}
        </button>
      </div>

      <div className="absolute bottom-3 left-3 z-[400] pointer-events-auto">
        <DepthLegend />
      </div>
    </div>
  );
}
