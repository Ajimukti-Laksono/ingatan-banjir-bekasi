import type { FloodReport } from '../types/report';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface AdminStats {
  total_reports: number;
  active_count: number;
  receded_count: number;
  hidden_count: number;
  verified_count: number;
}

export function getCsvExportUrl(): string {
  return `${API_URL}/api/export.csv`;
}

export async function adminLogin(
  email: string,
  password: string,
): Promise<{ token: string; user: AdminUser }> {
  const response = await fetch(`${API_URL}/api/admin/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const json = (await response.json()) as {
    token?: string;
    user?: AdminUser;
    message?: string;
  };

  if (!response.ok || !json.token || !json.user) {
    throw new Error(json.message || 'Login moderator gagal.');
  }

  return { token: json.token, user: json.user };
}

export async function adminLogout(token: string): Promise<void> {
  await fetch(`${API_URL}/api/admin/logout`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function fetchAdminReports(
  token: string,
): Promise<{ data: FloodReport[]; stats: AdminStats }> {
  const response = await fetch(`${API_URL}/api/admin/reports`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? 'Sesi moderator berakhir. Silakan login kembali.'
        : 'Gagal memuat antrean moderasi.',
    );
  }

  return (await response.json()) as { data: FloodReport[]; stats: AdminStats };
}

export async function moderateReport(
  token: string,
  reportId: string,
  action: 'verify' | 'hide' | 'restore' | 'delete',
): Promise<void> {
  const response = await fetch(`${API_URL}/api/admin/reports/${reportId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action }),
  });

  if (!response.ok) {
    const json = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(json.message || 'Gagal memproses moderasi.');
  }
}
