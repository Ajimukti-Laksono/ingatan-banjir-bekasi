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
php artisan serve
```
Server backend berjalan di `http://localhost:8000` dengan endpoint cek kesehatan di `GET /api/health`.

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
- [ ] **M1** — Database & API dasar (`reports`, `report_photos`, `spots`, `confirmations`, `users`)
- [ ] **M2** — Peta & daftar laporan (Leaflet, filter, popup detail)
- [ ] **M3** — Form laporan genangan tanpa login + kompresi foto
- [ ] **M4** — Pengelompokan titik (radius 75 m), riwayat, konfirmasi warga, tandai surut
- [ ] **M5** — Dashboard admin, ekspor CSV, API publik, widget cuaca Open-Meteo
- [ ] **M6** — Uji mobile, Lighthouse, unit test, CI, deploy produksi
