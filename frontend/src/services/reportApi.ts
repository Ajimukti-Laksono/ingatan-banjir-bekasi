import type { FloodReport, ReportFilters, SpotDetail } from '../types/report';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export async function fetchReports(
  filters: ReportFilters,
  signal?: AbortSignal,
): Promise<FloodReport[]> {
  const params = new URLSearchParams();

  if (filters.hours && filters.hours !== 'all') {
    params.set('hours', filters.hours);
  } else {
    params.set('hours', 'all');
  }

  if (filters.minDepth > 0) {
    params.set('min_depth', String(filters.minDepth));
  }

  if (filters.status) {
    params.set('status', filters.status);
  }

  if (filters.query.trim() !== '') {
    params.set('q', filters.query.trim());
  }

  const response = await fetch(`${API_URL}/api/reports?${params.toString()}`, {
    signal,
  });

  if (!response.ok) {
    throw new Error(`Gagal memuat laporan (HTTP ${response.status})`);
  }

  const json = (await response.json()) as { data: FloodReport[] };
  return json.data;
}

export interface CreateReportPayload {
  latitude: number;
  longitude: number;
  address_label?: string;
  depth_category: string;
  road_condition: string;
  description?: string;
  reporter_name?: string;
  photos?: File[];
}

export async function createReport(
  payload: CreateReportPayload,
): Promise<FloodReport> {
  const formData = new FormData();
  formData.append('latitude', String(payload.latitude));
  formData.append('longitude', String(payload.longitude));
  formData.append('depth_category', payload.depth_category);
  formData.append('road_condition', payload.road_condition);

  if (payload.address_label?.trim()) {
    formData.append('address_label', payload.address_label.trim());
  }
  if (payload.description?.trim()) {
    formData.append('description', payload.description.trim());
  }
  if (payload.reporter_name?.trim()) {
    formData.append('reporter_name', payload.reporter_name.trim());
  }

  for (const photo of payload.photos ?? []) {
    formData.append('photos[]', photo);
  }

  const response = await fetch(`${API_URL}/api/reports`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
    body: formData,
  });

  const json = (await response.json()) as {
    data?: FloodReport;
    message?: string;
    errors?: Record<string, string[]>;
  };

  if (!response.ok || !json.data) {
    const firstError = json.errors
      ? Object.values(json.errors).flat()[0]
      : undefined;
    throw new Error(
      firstError || json.message || `Gagal mengirim laporan (HTTP ${response.status})`,
    );
  }

  return json.data;
}

function getDeviceId(): string {
  const key = 'ibb_device_id';
  let existing = window.localStorage.getItem(key);
  if (!existing) {
    existing =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(key, existing);
  }
  return existing;
}

export async function fetchReportDetail(id: string): Promise<FloodReport> {
  const response = await fetch(`${API_URL}/api/reports/${id}`);
  if (!response.ok) {
    throw new Error(`Laporan tidak ditemukan (HTTP ${response.status})`);
  }
  const json = (await response.json()) as { data: FloodReport };
  return json.data;
}

export async function confirmReport(id: string): Promise<FloodReport> {
  const response = await fetch(`${API_URL}/api/reports/${id}/confirm`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'X-Device-Id': getDeviceId(),
    },
  });

  const json = (await response.json()) as {
    data?: FloodReport;
    message?: string;
  };

  if (!response.ok || !json.data) {
    throw new Error(json.message || 'Gagal mengonfirmasi laporan.');
  }

  return json.data;
}

export async function recedeReport(
  id: string,
  photo?: File | null,
): Promise<FloodReport> {
  const formData = new FormData();
  if (photo) {
    formData.append('photo', photo);
  }

  const response = await fetch(`${API_URL}/api/reports/${id}/recede`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
    body: formData,
  });

  const json = (await response.json()) as {
    data?: FloodReport;
    message?: string;
  };

  if (!response.ok || !json.data) {
    throw new Error(json.message || 'Gagal menandai sudah surut.');
  }

  return json.data;
}

export async function fetchSpotDetail(spotId: string): Promise<SpotDetail> {
  const response = await fetch(`${API_URL}/api/spots/${spotId}`);
  if (!response.ok) {
    throw new Error(`Gagal memuat riwayat titik (HTTP ${response.status})`);
  }
  const json = (await response.json()) as { data: SpotDetail };
  return json.data;
}

export async function uploadReportPhoto(
  reportId: string,
  photo: File,
): Promise<{ report: FloodReport; message: string }> {
  const formData = new FormData();
  formData.append('photo', photo);

  const response = await fetch(`${API_URL}/api/reports/${reportId}/photos`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
    body: formData,
  });

  const json = (await response.json()) as {
    data?: FloodReport;
    message?: string;
    errors?: Record<string, string[]>;
  };

  if (!response.ok || !json.data) {
    const firstError = json.errors
      ? Object.values(json.errors).flat()[0]
      : undefined;
    throw new Error(firstError || json.message || 'Gagal mengunggah foto.');
  }

  return {
    report: json.data,
    message: json.message || 'Bukti foto berhasil ditambahkan.',
  };
}
