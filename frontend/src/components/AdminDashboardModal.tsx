import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  adminLogin,
  adminLogout,
  fetchAdminReports,
  moderateReport,
  type AdminStats,
} from '../services/adminApi';
import type { FloodReport } from '../types/report';
import {
  DEPTH_META,
  VERIFICATION_META,
  formatRelativeTime,
} from '../utils/floodMeta';

interface AdminDashboardModalProps {
  onClose: () => void;
  onChanged: () => void;
}

const TOKEN_KEY = 'ibb_admin_token';

export default function AdminDashboardModal({
  onClose,
  onChanged,
}: AdminDashboardModalProps) {
  const [token, setToken] = useState<string | null>(() =>
    window.localStorage.getItem(TOKEN_KEY),
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [reports, setReports] = useState<FloodReport[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadReports = useCallback(async (activeToken: string) => {
    setLoading(true);
    setActionError(null);
    try {
      const res = await fetchAdminReports(activeToken);
      setReports(res.data);
      setStats(res.stats);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat data moderasi.';
      setActionError(msg);
      if (msg.includes('Sesi moderator')) {
        window.localStorage.removeItem(TOKEN_KEY);
        setToken(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadReports(token);
    }
  }, [token, loadReports]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError(null);
    try {
      const res = await adminLogin(email, password);
      window.localStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await adminLogout(token).catch(() => {});
    }
    window.localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setReports([]);
    setStats(null);
  };

  const handleModerate = async (
    reportId: string,
    action: 'verify' | 'hide' | 'restore' | 'delete',
  ) => {
    if (!token) return;
    setActionError(null);
    try {
      await moderateReport(token, reportId, action);
      await loadReports(token);
      onChanged();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Gagal memproses aksi moderasi.',
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="bg-brand-teal text-white px-5 py-3.5 border-b-2 border-brand-gold flex items-center justify-between">
          <div>
            <h2 id="admin-modal-title" className="font-display text-base font-bold">
              Dashboard Admin & Moderator
            </h2>
            <p className="text-xs text-brand-gold-light">
              Verifikasi, sembunyikan, atau hapus laporan warga
            </p>
          </div>
          <div className="flex items-center gap-2">
            {token && (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-white/15 hover:bg-white/25 px-3 py-1 text-xs font-medium"
              >
                Keluar
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-2.5 py-1 text-sm text-white/80 hover:text-white hover:bg-white/10"
              aria-label="Tutup dashboard admin"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!token ? (
            <form
              onSubmit={handleLogin}
              className="max-w-sm mx-auto py-6 space-y-4 text-sm"
            >
              <h3 className="text-sm font-semibold text-slate-800">
                Masuk sebagai Admin / Moderator
              </h3>
              {authError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {authError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-teal"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-teal"
                />
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full rounded-lg bg-brand-teal hover:bg-brand-teal-dark text-white text-xs font-semibold py-2.5 disabled:opacity-60"
              >
                {loggingIn ? 'Memeriksa...' : 'Masuk'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {actionError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {actionError}
                </div>
              )}

              {stats && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  <div className="rounded-lg border border-slate-200 p-2.5">
                    <div className="text-base font-bold text-slate-800">
                      {stats.total_reports}
                    </div>
                    <div className="text-[11px] text-slate-500">Total</div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-2.5">
                    <div className="text-base font-bold text-amber-600">
                      {stats.active_count}
                    </div>
                    <div className="text-[11px] text-slate-500">Aktif</div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-2.5">
                    <div className="text-base font-bold text-emerald-700">
                      {stats.receded_count}
                    </div>
                    <div className="text-[11px] text-slate-500">Surut</div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-2.5">
                    <div className="text-base font-bold text-brand-teal">
                      {stats.verified_count}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Terverifikasi
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-2.5">
                    <div className="text-base font-bold text-slate-500">
                      {stats.hidden_count}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Disembunyikan
                    </div>
                  </div>
                </div>
              )}

              {loading ? (
                <p className="text-xs text-slate-500">Memuat laporan...</p>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  {reports.map((report) => {
                    const depth = DEPTH_META[report.depth_category];
                    const verification = VERIFICATION_META[report.verification];
                    return (
                      <div
                        key={report.id}
                        className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="font-semibold text-slate-900">
                            {report.address_label || 'Titik Genangan Bekasi'}{' '}
                            <span className="font-normal text-slate-400">
                              · {formatRelativeTime(report.reported_at)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full border ${depth.badgeClass}`}
                            >
                              {depth.shortLabel}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full border ${verification.badgeClass}`}
                            >
                              {verification.label}
                            </span>
                            <span className="px-2 py-0.5 rounded-full border bg-slate-100 text-slate-700 border-slate-200">
                              Status: {report.status}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {report.verification !== 'moderator' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleModerate(report.id, 'verify')
                              }
                              className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                            >
                              Verifikasi
                            </button>
                          )}
                          {report.status !== 'hidden' ? (
                            <button
                              type="button"
                              onClick={() => handleModerate(report.id, 'hide')}
                              className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-medium"
                            >
                              Sembunyikan
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleModerate(report.id, 'restore')
                              }
                              className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white font-medium"
                            >
                              Pulihkan
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleModerate(report.id, 'delete')}
                            className="px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white font-medium"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
