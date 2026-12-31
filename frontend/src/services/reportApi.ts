import type { FloodReport, ReportFilters } from '../types/report';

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
