import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';

interface LocationPickerMapProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
}

const PIN_ICON = L.divIcon({
  className: 'custom-flood-pin',
  html: `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;background:#0F4C5C;border:3px solid #E3B23C;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

function PinEventHandler({
  latitude,
  longitude,
  onChange,
}: LocationPickerMapProps) {
  const map = useMap();

  useEffect(() => {
    map.panTo([latitude, longitude], { animate: true });
  }, [map, latitude, longitude]);

  useMapEvents({
    click(e) {
      onChange(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6)),
      );
    },
  });

  return null;
}

export default function LocationPickerMap({
  latitude,
  longitude,
  onChange,
}: LocationPickerMapProps) {
  const eventHandlers = useMemo(
    () => ({
      dragend(e: L.DragEndEvent) {
        const marker = e.target as L.Marker;
        const pos = marker.getLatLng();
        onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      },
    }),
    [onChange],
  );

  return (
    <div className="w-full h-48 rounded-lg overflow-hidden border border-slate-300">
      <MapContainer
        center={[latitude, longitude]}
        zoom={15}
        scrollWheelZoom
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <PinEventHandler
          latitude={latitude}
          longitude={longitude}
          onChange={onChange}
        />
        <Marker
          position={[latitude, longitude]}
          draggable
          icon={PIN_ICON}
          eventHandlers={eventHandlers}
        />
      </MapContainer>
    </div>
  );
}
