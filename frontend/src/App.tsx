import { useEffect, useState } from 'react';

interface HealthStatus {
  status: string;
  app?: string;
  database?: string;
  timestamp?: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/api/health`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as HealthStatus;
      })
      .then((data) => {
        setHealth(data);
        setError(null);
      })
      .catch((err: Error) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-brand-teal text-white shadow-md border-b-4 border-brand-gold">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">
              Ingatan Banjir Bekasi
            </h1>
            <p className="text-xs text-brand-gold-light">
              Arsip terbuka genangan berbasis laporan warga
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-brand-gold px-3 py-1 text-xs font-semibold text-brand-teal-dark">
            MVP · Milestone M0
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-10">
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-800">
            Status Sistem & Koneksi Backend
          </h2>
          <p className="text-sm text-slate-600">
            Kerangka awal frontend (React + Vite + Tailwind) dan backend
            (Laravel + MySQL) siap dikembangkan ke tahap peta dan API laporan.
          </p>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm">
            {loading && <p className="text-slate-500">Memeriksa koneksi API...</p>}
            {!loading && error && (
              <p className="text-amber-700">
                Backend belum merespons ({error}). Jalankan server Laravel di{' '}
                <code className="font-mono text-xs bg-slate-200 px-1.5 py-0.5 rounded">
                  {API_URL}
                </code>
                .
              </p>
            )}
            {!loading && health && (
              <div className="space-y-1 text-slate-700">
                <p>
                  <span className="font-medium">API Status:</span>{' '}
                  <span className="text-emerald-700 font-semibold">
                    {health.status}
                  </span>
                </p>
                {health.database && (
                  <p>
                    <span className="font-medium">Database:</span>{' '}
                    <span className="text-emerald-700 font-semibold">
                      {health.database}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>

          <p className="text-xs text-slate-500">
            Catatan: Platform ini adalah arsip komunitas dan bukan sistem
            peringatan dini resmi. Untuk keadaan darurat hubungi layanan resmi
            BMKG/BPBD Kota & Kabupaten Bekasi.
          </p>
        </section>
      </main>
    </div>
  );
}
