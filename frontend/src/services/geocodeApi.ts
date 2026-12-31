export interface GeocodedPlace {
  lat: number;
  lon: number;
  displayName: string;
}

export async function searchBekasiLocation(
  query: string,
  signal?: AbortSignal,
): Promise<GeocodedPlace | null> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return null;

  const hasBekasi = trimmed.toLowerCase().includes('bekasi');
  const searchQuery = hasBekasi ? trimmed : `${trimmed}, Bekasi, Indonesia`;

  const params = new URLSearchParams({
    q: searchQuery,
    format: 'json',
    limit: '1',
    countrycodes: 'id',
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    {
      signal,
      headers: {
        Accept: 'application/json',
      },
    },
  );

  if (!response.ok) {
    return null;
  }

  const results = (await response.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
  }>;

  if (!results || results.length === 0) {
    return null;
  }

  return {
    lat: Number(results[0].lat),
    lon: Number(results[0].lon),
    displayName: results[0].display_name,
  };
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function buildDirectionsUrl(
  destinationLat: number,
  destinationLon: number,
  userLocation: [number, number] | null,
): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${destinationLat},${destinationLon}`,
  });
  if (userLocation) {
    params.set('origin', `${userLocation[0]},${userLocation[1]}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
