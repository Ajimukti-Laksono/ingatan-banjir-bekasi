# Ingatan Banjir Bekasi

Peta dokumentasi genangan banjir berbasis laporan warga untuk Kota dan Kabupaten Bekasi.
Lihat [docs/PRD.md](docs/PRD.md) untuk rencana produk lengkap.

## Struktur Proyek

- `frontend/` — React + TypeScript + Vite + Tailwind CSS
- `backend/` — Laravel 12 (PHP 8.2+) + MySQL (Laragon)
- `docs/` — PRD dan dokumen pendukung

## Cara Menjalankan (Lokal dengan Laragon)

### Prasyarat
- Laragon (Apache/Nginx + MySQL berjalan)
- PHP >= 8.2 & Composer
- Node.js >= 18 & npm

### 1. Database
Buat database MySQL di Laragon (HeidiSQL / phpMyAdmin / CLI):
```sql
CREATE DATABASE IF NOT EXISTS ingatan_banjir_bekasi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend (Laravel)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan serve
```
Server backend berjalan di `http://localhost:8000`:
- `GET /api/health` — cek status server & koneksi database
- `GET /api/reports?hours=24&min_depth=30` — daftar laporan genangan aktif
- `POST /api/reports` — kirim laporan genangan baru (tervalidasi & rate-limited)

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Aplikasi frontend berjalan di `http://localhost:5173`.

## Status Milestone

- [x] **M0** — Setup repo, struktur folder, `.gitignore`, `.env.example`, koneksi database MySQL, endpoint `/api/health`, kerangka frontend
- [x] **M1** — Database & API dasar (`spots`, `reports`, `report_photos`, `confirmations`, `users`), `GET/POST /api/reports` dengan validasi & rate limit, seeder 8 titik Bekasi
- [x] **M2** — Peta & daftar laporan (Leaflet + OpenStreetMap, marker berwarna menurut ketinggian, legenda, filter waktu/ketinggian/status/pencarian, panel daftar, popup detail)
- [x] **M3** — Form laporan tanpa login (GPS + pin bisa digeser, ketinggian & kondisi jalan, upload foto maks 3 dengan kompresi klien & hapus EXIF)
- [x] **M4** — Pengelompokan titik (radius 75 m), halaman/modal detail titik dengan linimasa & statistik, konfirmasi warga (*"Saya juga melihat ini"*), tandai sudah surut + hitung durasi genangan
- [x] **M5** — Dashboard admin/moderator (login, verifikasi/sembunyikan/hapus), ekspor CSV (`/api/export.csv`), API publik baca-saja, widget prakiraan hujan Open-Meteo dengan disclaimer
- [ ] **M6** — Uji mobile, Lighthouse, unit test, CI, deploy produksi
