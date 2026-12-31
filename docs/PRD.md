# PRD — Ingatan Banjir Bekasi

**Nama produk:** Ingatan Banjir Bekasi (nama kerja: GENANG)
**Versi dokumen:** 1.0
**Tanggal:** 31 Desember 2026
**Pemilik produk:** Aji Mukti Laksono
**Status:** Draft untuk pengembangan MVP

---

## 1. Ringkasan Produk

Ingatan Banjir Bekasi adalah aplikasi web berbasis peta yang mendokumentasikan genangan banjir di Kota dan Kabupaten Bekasi berdasarkan laporan warga. Setiap laporan berisi lokasi, waktu, perkiraan ketinggian air, foto, dan kondisi jalan. Laporan yang terkumpul membentuk peta historis: titik mana yang selalu tergenang lebih dulu, seberapa dalam, dan berapa lama surutnya.

Produk ini bukan aplikasi peringatan dini resmi dan tidak menggantikan informasi BMKG/BPBD. Nilai utamanya adalah **ingatan kolektif**: data genangan per titik yang selama ini hanya tersebar di grup WhatsApp dan ingatan warga, dikumpulkan menjadi arsip terbuka yang bisa dicari, dibandingkan antarwaktu, dan dipakai untuk keputusan sehari-hari (memilih rute, memperkirakan risiko, merencanakan evakuasi mandiri).

## 2. Latar Belakang dan Masalah

1. Bekasi mengalami banjir/genangan berulang hampir setiap musim hujan, tetapi dokumentasi publik per titik jalan/RT sangat minim.
2. Informasi genangan menyebar di grup WhatsApp dan media sosial: cepat, tetapi tidak terstruktur, tidak bisa dicari kembali, dan hilang dalam hitungan hari.
3. Warga yang akan bepergian tidak punya cara mudah menjawab pertanyaan sederhana: "Jalan ini biasanya tergenang sedalam apa? Sudah surut belum?"
4. Data historis yang rapi juga berguna untuk RT/RW, kelurahan, peneliti, dan jurnalis untuk melihat pola titik rawan dari tahun ke tahun.

## 3. Tujuan Produk

- Mendokumentasikan laporan genangan warga secara terstruktur dan terverifikasi ringan.
- Menyediakan peta genangan terkini (24 jam terakhir) dan peta historis per titik.
- Membantu warga menilai kondisi rute perjalanan berdasarkan laporan terbaru dan riwayat titik.
- Membangun dataset terbuka genangan Bekasi yang bertambah nilainya setiap musim hujan.
- Menjadi project portofolio yang menunjukkan kemampuan full-stack: peta interaktif, crowdsourcing, moderasi, API, dan analisis data.

### Indikator keberhasilan MVP

- 100 laporan valid pertama terkumpul dari minimal 20 titik berbeda.
- Waktu median dari membuka halaman sampai laporan terkirim di bawah 2 menit.
- Halaman peta dapat dibuka dan dipakai dengan baik di HP kelas menengah.
- Minimal 10 laporan terverifikasi oleh moderator komunitas (RT/RW/relawan).

## 4. Bukan Tujuan (Non-Goals)

- Bukan sistem peringatan dini resmi; tidak mengklaim prediksi banjir yang akurat.
- Bukan pengganti layanan darurat; untuk keadaan darurat pengguna diarahkan ke nomor resmi.
- Tidak menyediakan rute navigasi turn-by-turn pada MVP.
- Tidak mengumpulkan data pribadi sensitif; laporan dapat dikirim tanpa akun.

## 5. Pengguna Sasaran

| Persona | Kebutuhan utama |
|---|---|
| Warga terdampak | Melaporkan genangan di lingkungannya dengan cepat dari HP. |
| Pengguna jalan/pengendara | Mengecek apakah rute yang akan dilewati tergenang dan seberapa dalam. |
| Pengurus RT/RW dan relawan | Memantau titik rawan di wilayahnya dan memverifikasi laporan. |
| Peneliti/jurnalis/mahasiswa | Mengunduh data historis untuk analisis pola banjir. |
| Admin/moderator | Menjaga kualitas data, menghapus laporan palsu/spam. |

## 6. Ruang Lingkup MVP

### 6.1 Fitur inti (wajib)

1. **Peta genangan**
   - Peta interaktif wilayah Bekasi (Leaflet + OpenStreetMap).
   - Marker laporan dengan warna berdasarkan ketinggian air.
   - Filter waktu: 6 jam, 24 jam, 7 hari, semua (historis).
   - Filter ketinggian minimum.
   - Klik marker menampilkan detail laporan.

2. **Kirim laporan genangan**
   - Tanpa login (nama opsional) agar friksi rendah.
   - Lokasi otomatis dari GPS, dapat digeser manual di peta.
   - Pilihan ketinggian: semata kaki (±10 cm), sebetis (±30 cm), selutut (±50 cm), sepaha (±70 cm), sepinggang (±100 cm), di atas sepinggang.
   - Kondisi jalan: bisa dilewati motor, hanya mobil, tidak bisa dilewati, arus deras.
   - Foto opsional (maksimal 3), keterangan singkat opsional.
   - Anti-spam dasar: rate limit per IP/perangkat dan captcha ringan bila diperlukan.

3. **Detail dan riwayat titik**
   - Setiap laporan punya halaman/URL sendiri yang bisa dibagikan.
   - Titik yang berdekatan dikelompokkan; riwayat laporan di titik yang sama ditampilkan sebagai linimasa.
   - Statistik titik: jumlah kejadian, ketinggian maksimum tercatat, rata-rata durasi surut (dari laporan "sudah surut").

4. **Laporan "sudah surut"**
   - Siapa pun dapat menandai titik sudah surut dengan foto opsional.
   - Status titik berubah dan durasi genangan tercatat.

5. **Verifikasi komunitas**
   - Pengguna lain dapat menekan "Saya juga melihat ini" untuk menguatkan laporan.
   - Laporan dengan minimal 3 konfirmasi atau 1 verifikasi moderator diberi label "Terverifikasi".
   - Tombol laporkan untuk konten tidak pantas.

6. **Dashboard admin/moderator**
   - Login admin, daftar laporan masuk, setujui/sembunyikan/hapus.
   - Tandai laporan sebagai terverifikasi.
   - Statistik sederhana: laporan per hari, titik terbanyak, ketinggian terbanyak.

7. **Data terbuka**
   - Unduh data laporan (CSV) untuk rentang tanggal tertentu.
   - API publik baca-saja untuk laporan dan titik rawan.

8. **Info cuaca pendukung**
   - Tampilkan prakiraan hujan wilayah Bekasi dari API cuaca terbuka (mis. Open-Meteo) sebagai konteks, dengan label jelas bahwa ini bukan peringatan resmi.

### 6.2 Di luar MVP (fase berikutnya)

- Notifikasi WhatsApp/Telegram untuk titik yang diikuti pengguna.
- Saran rute aman berbasis laporan aktif.
- Skor risiko titik dari data historis + curah hujan.
- Akun pengguna, reputasi pelapor, dan lencana relawan.
- Integrasi data tinggi muka air sungai/pintu air bila tersedia publik.
- Aplikasi mobile/PWA offline-first untuk wilayah sinyal lemah.
- Ekspor peta titik rawan per kelurahan untuk RT/RW.

## 7. Alur Pengguna Utama

### 7.1 Melaporkan genangan

1. Pengguna membuka situs, melihat peta Bekasi dan tombol besar "Laporkan Genangan".
2. Browser meminta izin lokasi; pin muncul di posisi pengguna dan bisa digeser.
3. Pengguna memilih ketinggian air dan kondisi jalan, mengunggah foto bila ada.
4. Pengguna menekan "Kirim". Laporan langsung tampil di peta dengan label "Belum terverifikasi".
5. Pengguna mendapat tautan laporan untuk dibagikan ke grup WhatsApp.

### 7.2 Mengecek rute

1. Pengguna membuka peta, filter "24 jam terakhir".
2. Pengguna mencari nama jalan/daerah atau menggeser peta ke rute tujuan.
3. Marker menunjukkan ketinggian dan waktu laporan terakhir; pengguna menilai sendiri apakah rute aman dilewati.

### 7.3 Moderasi

1. Admin login dan membuka antrean laporan terbaru.
2. Admin memeriksa foto, lokasi, dan duplikasi.
3. Admin memverifikasi, menyembunyikan, atau menghapus laporan.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F-01 | Peta interaktif dengan marker berwarna menurut ketinggian | Wajib |
| F-02 | Filter laporan berdasarkan waktu dan ketinggian | Wajib |
| F-03 | Form laporan tanpa login dengan GPS dan pin manual | Wajib |
| F-04 | Upload foto maksimal 3 per laporan, terkompresi otomatis | Wajib |
| F-05 | Halaman detail laporan dengan URL yang bisa dibagikan | Wajib |
| F-06 | Pengelompokan laporan menjadi titik dan linimasa riwayat | Wajib |
| F-07 | Tandai sudah surut dan hitung durasi genangan | Wajib |
| F-08 | Konfirmasi komunitas "saya juga melihat ini" | Wajib |
| F-09 | Dashboard admin untuk moderasi dan verifikasi | Wajib |
| F-10 | Unduh CSV dan API publik baca-saja | Wajib |
| F-11 | Widget prakiraan hujan Bekasi | Sebaiknya |
| F-12 | Pencarian nama jalan/daerah (geocoding) | Sebaiknya |
| F-13 | Mode gelap | Opsional |

## 9. Kebutuhan Non-Fungsional

- **Mobile-first:** mayoritas pengguna dari HP; target Lighthouse performance ≥ 85 di mobile.
- **Cepat di jaringan lambat:** peta dan daftar laporan dimuat bertahap; foto dikompresi di sisi klien sebelum unggah.
- **Keamanan:** validasi input di server, rate limiting, sanitasi teks, proteksi upload (tipe dan ukuran file), autentikasi admin yang aman.
- **Privasi:** lokasi laporan adalah lokasi genangan, bukan rumah pelapor; nama pelapor opsional; metadata EXIF foto dihapus sebelum disimpan.
- **Aksesibilitas:** kontras warna cukup, target sentuh besar, label form jelas, dapat dipakai dengan keyboard.
- **Ketersediaan:** deployment sederhana (Vercel + database terkelola) dengan backup database berkala.

## 10. Model Data

### 10.1 Tabel `reports`

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID | Primary key |
| spot_id | UUID, nullable | Titik genangan hasil pengelompokan |
| latitude, longitude | decimal | Koordinat laporan |
| address_label | string, nullable | Nama jalan/daerah hasil reverse geocoding |
| depth_category | enum | ankle, calf, knee, thigh, waist, above_waist |
| depth_cm_estimate | integer | Estimasi cm dari kategori |
| road_condition | enum | passable_motorcycle, cars_only, impassable, strong_current |
| description | text, nullable | Keterangan pelapor |
| reporter_name | string, nullable | Opsional |
| status | enum | active, receded, hidden |
| verification | enum | unverified, community, moderator |
| confirmations_count | integer | Jumlah konfirmasi warga |
| reported_at | timestamp | Waktu kejadian menurut pelapor |
| receded_at | timestamp, nullable | Waktu dinyatakan surut |
| created_at, updated_at | timestamp | Audit |

### 10.2 Tabel `report_photos`

id, report_id, url, width, height, created_at.

### 10.3 Tabel `spots`

id, name (opsional, mis. nama jalan), latitude, longitude (sentroid), total_reports, max_depth_cm, first_reported_at, last_reported_at.

Pengelompokan: laporan baru dalam radius ±75 meter dari titik yang ada dianggap titik yang sama.

### 10.4 Tabel `confirmations` dan `users`

- `confirmations`: id, report_id, device_fingerprint/IP hash, created_at. Satu perangkat hanya bisa mengonfirmasi satu laporan sekali.
- `users`: id, name, email, password_hash, role (admin, moderator).

## 11. API (MVP)

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/reports?hours=24&min_depth=30` | Daftar laporan aktif |
| POST | `/api/reports` | Kirim laporan baru |
| GET | `/api/reports/:id` | Detail laporan |
| POST | `/api/reports/:id/confirm` | Konfirmasi warga |
| POST | `/api/reports/:id/recede` | Tandai sudah surut |
| GET | `/api/spots` | Daftar titik rawan beserta statistik |
| GET | `/api/spots/:id` | Detail titik dan linimasa |
| GET | `/api/export.csv?from=&to=` | Unduh data terbuka |
| POST | `/api/admin/login` | Login admin |
| PATCH | `/api/admin/reports/:id` | Verifikasi/sembunyikan/hapus |

## 12. Teknologi yang Direkomendasikan

- **Frontend:** React + TypeScript + Vite, Tailwind CSS, Leaflet (React Leaflet) dengan tile OpenStreetMap.
- **Backend:** Node.js (Fastify/Express) atau Laravel; pilih satu dan konsisten. Rekomendasi: Laravel bila ingin autentikasi dan admin cepat jadi, Node.js bila ingin satu bahasa dengan frontend.
- **Database:** PostgreSQL (Supabase/Neon untuk tier gratis), ekstensi PostGIS opsional untuk query radius.
- **Penyimpanan foto:** Cloudinary atau Supabase Storage, dengan kompresi dan penghapusan EXIF.
- **Cuaca:** Open-Meteo API (gratis, tanpa kunci).
- **Deployment:** Vercel (frontend) + Railway/Render (backend) atau satu VPS kecil.
- **Kualitas:** unit test untuk logika pengelompokan titik dan validasi, GitHub Actions untuk CI, README lengkap dengan screenshot dan arsitektur.

## 13. Kepercayaan, Moderasi, dan Keselamatan

- Laporan baru tampil dengan label "Belum terverifikasi" sampai dikonfirmasi warga/moderator.
- Rate limit dan deteksi duplikat (lokasi + waktu berdekatan) untuk mencegah spam.
- Foto yang mengandung wajah/plat nomor dapat disembunyikan moderator; anjurkan pelapor memotret genangan, bukan orang.
- Halaman selalu menampilkan pengingat keselamatan: jangan menerobos arus deras, dan nomor darurat resmi.
- Data lokasi ditampilkan apa adanya karena ini lokasi genangan publik, bukan alamat pribadi.

## 14. Rencana Pengembangan

### Fase 1 — MVP (2–3 minggu)

- Minggu 1: setup proyek, database, API laporan, peta dasar, form laporan.
- Minggu 2: detail laporan, pengelompokan titik, konfirmasi, tandai surut, upload foto.
- Minggu 3: dashboard admin, ekspor CSV, widget cuaca, pengujian, deployment, README.

### Fase 2 — Penguatan data (1–2 bulan)

- Ajak 5–10 relawan/RT di titik rawan untuk uji coba saat hujan.
- Skor risiko titik, notifikasi Telegram untuk titik yang diikuti.
- Halaman statistik per kecamatan/kelurahan.

### Fase 3 — Pengembangan lanjut

- Saran rute aman, PWA offline, akun dan reputasi pelapor.
- Kemitraan data dengan komunitas/kelurahan/BPBD setempat bila memungkinkan.

## 15. Risiko dan Mitigasi

| Risiko | Mitigasi |
|---|---|
| Laporan palsu/spam | Label verifikasi, rate limit, moderasi, konfirmasi komunitas |
| Sedikit laporan di awal | Fokus 1–2 kecamatan rawan dulu, ajak relawan RT, bagikan tautan laporan ke grup warga |
| Data dianggap peringatan resmi | Disclaimer jelas di semua halaman, arahkan ke BMKG/BPBD |
| Foto melanggar privasi | Hapus EXIF, moderasi, panduan memotret genangan |
| Biaya server | Tier gratis Vercel/Supabase/Cloudinary untuk MVP |

## 16. Kriteria Penerimaan MVP

- Pengguna dapat mengirim laporan dari HP dalam waktu kurang dari 2 menit tanpa membuat akun.
- Laporan baru muncul di peta dan dapat dibagikan lewat tautan.
- Filter waktu dan ketinggian bekerja dan mengubah marker di peta.
- Laporan dalam radius 75 meter tergabung ke titik yang sama dan riwayatnya tampil.
- Admin dapat login, memverifikasi, menyembunyikan, dan menghapus laporan.
- Data dapat diunduh sebagai CSV dan dibaca lewat API publik.
- Situs responsif, lolos uji dasar keamanan upload dan rate limit.

## 17. Posisi di Portofolio

Cerita yang ditampilkan di portofolio:

> "Bekasi banjir hampir setiap tahun, tetapi tidak ada arsip terbuka tentang titik mana yang tergenang dan seberapa dalam. Saya membangun Ingatan Banjir Bekasi: peta laporan warga dengan verifikasi komunitas, riwayat per titik, dan data terbuka, menggabungkan pengalaman saya membangun dashboard data GeoEcon Insight dan aplikasi warga SIWARNA."

Bukti yang disiapkan: tautan demo langsung, repo GitHub dengan README dan diagram arsitektur, screenshot peta dan form laporan, angka penggunaan nyata (jumlah laporan dan titik), serta tulisan singkat tentang keputusan teknis (pengelompokan titik, moderasi tanpa login, kompresi foto).

---

*Dokumen ini adalah rencana produk untuk keperluan pengembangan dan portofolio. Nama, fitur, dan jadwal dapat disesuaikan setelah uji coba lapangan pertama.*
