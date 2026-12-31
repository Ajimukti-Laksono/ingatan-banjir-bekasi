# Ingatan Banjir Bekasi

Peta dokumentasi genangan banjir berbasis laporan warga untuk Kota dan Kabupaten Bekasi.
Lihat [docs/PRD.md](docs/PRD.md) untuk rencana produk lengkap.

## Arsitektur Sistem

```mermaid
flowchart LR
    U[Warga / Pengendara / Moderator] --> FE[Frontend: React + TypeScript + Vite + Tailwind + Leaflet]
    FE -->|REST API / FormData| BE[Backend: Laravel 12 API]
    FE -->|Prakiraan Hujan| OM[Open-Meteo API]
    FE -->|Tile Peta| OSM[OpenStreetMap]
    BE --> DB[(MySQL / PostgreSQL)]
    BE --> ST[Public Storage / Foto Tanpa EXIF]
```

## Fitur Utama (MVP)

- **Peta Genangan Interaktif (Leaflet + OpenStreetMap):** Marker berwarna berdasarkan 6 tingkat ketinggian air (`±10 cm` hingga `>100 cm`) dan status `Sudah surut`, dilengkapi legenda serta popup detail.
- **Filter & Pencarian:** Filter waktu (`6 jam`, `24 jam`, `7 hari`, `Semua`), ketinggian minimum, status (`Aktif`, `Aktif & Surut`, `Sudah surut`), dan pencarian jalan/wilayah.
- **Kirim Laporan Tanpa Login:** Ambil lokasi GPS atau geser pin manual di peta, pilih ketinggian air dan kondisi jalan, serta unggah maksimal 3 foto dengan kompresi otomatis di klien dan penghapusan metadata EXIF di server.
- **Pengelompokan Titik (Radius 75 m) & Linimasa:** Laporan dalam radius ≤ 75 meter otomatis digabungkan menjadi satu titik (`spots`) dengan statistik total kejadian, ketinggian maksimum, dan rata-rata durasi surut.
- **Verifikasi Komunitas & Tandai Surut:** Tombol *"Saya juga melihat ini"* (1 perangkat 1 kali; otomatis terverifikasi warga pada konfirmasi ke-3), tombol *"Tandai Sudah Surut"* dengan foto opsional, dan tautan laporan yang bisa dibagikan (`?report=<id>`).
- **Dashboard Admin / Moderator:** Login berbasis token untuk memverifikasi, menyembunyikan, memulihkan, atau menghapus laporan beserta statistik ringkas.
- **Data Terbuka & Info Cuaca:** Unduh dataset laporan dalam format CSV (`/api/export.csv`) dan widget prakiraan hujan Bekasi dari Open-Meteo dengan disclaimer non-resmi.

## Struktur Proyek

- `frontend/` — React 18 + TypeScript + Vite + Tailwind CSS + Leaflet
- `backend/` — Laravel 12 (PHP 8.2+) + MySQL (Laragon) / PostgreSQL
- `docs/` — PRD dan dokumen pendukung
- `.github/workflows/ci.yml` — GitHub Actions CI untuk backend & frontend

## Cara Menjalankan (Lokal dengan Laragon)

### Prasyarat
- Laragon (MySQL berjalan)
- PHP >= 8.2 & Composer
- Node.js >= 18 & npm

### 1. Database
Buat database MySQL di Laragon:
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
php artisan storage:link
php artisan serve
```
*(Opsional)* Untuk membuat akun admin/moderator lokal, isi `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di `backend/.env`, lalu jalankan:
```bash
php artisan db:seed --class=AdminUserSeeder
```

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Aplikasi frontend berjalan di `http://localhost:5173` dan backend di `http://127.0.0.1:8000`.

## Daftar Endpoint API

| Method | Endpoint | Fungsi |
|---|---|---|
| `GET` | `/api/health` | Status server dan koneksi database |
| `GET` | `/api/reports` | Daftar laporan (`?hours=`, `?min_depth=`, `?status=`, `?q=`) |
| `POST` | `/api/reports` | Kirim laporan baru (rate limit 10/menit per IP) |
| `GET` | `/api/reports/{id}` | Detail laporan dan durasi genangan |
| `POST` | `/api/reports/{id}/confirm` | Konfirmasi warga (*"Saya juga melihat ini"*) |
| `POST` | `/api/reports/{id}/recede` | Tandai sudah surut (+ foto opsional) |
| `GET` | `/api/spots` | Daftar titik genangan beserta statistik |
| `GET` | `/api/spots/{id}` | Detail titik dan linimasa riwayat |
| `GET` | `/api/export.csv` | Unduh dataset CSV (`?from=`, `?to=`) |
| `POST` | `/api/admin/login` | Login admin/moderator |
| `GET` | `/api/admin/reports` | Antrean moderasi & statistik (Bearer token) |
| `PATCH` | `/api/admin/reports/{id}` | Moderasi laporan (`verify`, `hide`, `restore`, `delete`) |

## Pengujian

```bash
# Backend (PHPUnit)
cd backend
php artisan test

# Frontend (TypeScript + Vite build)
cd frontend
npm run build
```

## Panduan Deploy Produksi

### 1. Backend (`backend/`) — Railway / Render
- Arahkan root directory ke `backend/` (menggunakan `backend/Procfile`).
- Hubungkan database PostgreSQL (Supabase / Neon / Railway) atau MySQL terkelola.
- Atur environment variables: `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY`, `APP_URL`, `FRONTEND_URL` (URL Vercel), `DB_CONNECTION`, `DATABASE_URL` (atau `DB_HOST`/`DB_PORT`/`DB_DATABASE`/`DB_USERNAME`/`DB_PASSWORD`), serta `ADMIN_EMAIL` & `ADMIN_PASSWORD` untuk seeder moderator.

### 2. Frontend (`frontend/`) — Vercel
- Arahkan Root Directory ke `frontend/` (Build Command: `npm run build`, Output Directory: `dist`, sudah dilengkapi `frontend/vercel.json`).
- Atur environment variable `VITE_API_URL` mengarah ke URL backend produksi.

## Status Milestone

- [x] **M0** — Setup repo, struktur folder, `.gitignore`, `.env.example`, koneksi database MySQL, endpoint `/api/health`, kerangka frontend
- [x] **M1** — Database & API dasar (`spots`, `reports`, `report_photos`, `confirmations`, `users`), `GET/POST /api/reports` dengan validasi & rate limit, seeder 8 titik Bekasi
- [x] **M2** — Peta & daftar laporan (Leaflet + OpenStreetMap, marker berwarna menurut ketinggian, legenda, filter waktu/ketinggian/status/pencarian, panel daftar, popup detail)
- [x] **M3** — Form laporan tanpa login (GPS + pin bisa digeser, ketinggian & kondisi jalan, upload foto maks 3 dengan kompresi klien & hapus EXIF)
- [x] **M4** — Pengelompokan titik (radius 75 m), halaman/modal detail titik dengan linimasa & statistik, konfirmasi warga (*"Saya juga melihat ini"*), tandai sudah surut + hitung durasi genangan
- [x] **M5** — Dashboard admin/moderator (login, verifikasi/sembunyikan/hapus), ekspor CSV (`/api/export.csv`), API publik baca-saja, widget prakiraan hujan Open-Meteo dengan disclaimer
- [x] **M6** — GitHub Actions CI, uji responsivitas mobile, unit & feature tests lengkap, README final dengan diagram arsitektur
