# 08 — Alur Aplikasi

## 1. Navigasi Global & Mode Antarmuka
**Menu aktif pada sidebar (6 halaman):**
- **Menu Utama:** Ringkasan Dashboard (`/`) → Insight Utama (`/insight`) → Kalkulator Risiko (`/kalkulator-risiko`)
- **Analisis & Data:** Analisis Lead Time (`/analisis-lead-time`) → Eksplorasi Dataset (`/eksplorasi-dataset`)
- **Informasi:** Tentang & Tim (`/tentang`)

**Route teknis tersembunyi dari sidebar (akses via URL langsung):**
- Analisis Probabilitas (`/probabilitas`) dan Uji Hipotesis (`/uji-hipotesis`) disembunyikan dari sidebar agar manajemen hotel fokus pada ringkasan keputusan, namun tetap aktif jika dibuka melalui URL langsung atau tautan detail teknis.

**Toggle Mode Sederhana / Statistik:** Header menyediakan toggle mode untuk menyesuaikan kepadatan informasi (Mode Sederhana menyembunyikan badge teknis `is_canceled` dan `α = 0,05` serta menyederhanakan `FilterBar` dengan panel *Filter lanjutan*).

Panel filter bersama (`FilterBar`) tampil pada halaman yang bergantung pada filter populasi (`/`, `/analisis-lead-time`, `/eksplorasi-dataset`, `/probabilitas`, `/uji-hipotesis`) dan **disembunyikan** pada `/insight`, `/kalkulator-risiko`, serta `/tentang`. Tampilkan filter aktif secara jelas dan sediakan aksi atur ulang (*reset*).

## 2. Dashboard Overview
1. Frontend meminta data ringkasan dengan filter aktif.
2. Backend memvalidasi filter dan memilih catatan data.
3. Backend mengembalikan jumlah pemesanan, jumlah/tingkat pembatalan, dan rincian hotel.
4. Frontend merender kartu KPI, grafik kategori, dan ringkasan dataset.
5. Pengguna dapat menavigasi ke modul terperinci.

## 3. Probability Analysis (dan Integrasi Confidence Interval)
1. Pengguna memilih variabel pengelompokan (misalnya `hotel`, `customer_type`, `deposit_type`, `market_segment`) dan tingkat kepercayaan (`90%`, `95%`, atau `99%`).
2. Frontend halaman `/probabilitas` meminta probabilitas keseluruhan dan per kelompok melalui endpoint `/api/v1/probability`.
3. Backend mengembalikan `x`/`n`, proporsi empiris, Wilson *confidence interval* (`ci_lower`, `ci_upper`), dan label kelompok.
4. **Integrasi Confidence Interval:** *Confidence Interval* **bukan** halaman UI terpisah. Selain disertakan langsung pada `/api/v1/probability`, perhitungan Wilson *Confidence Interval* untuk satu kategori/kelompok spesifik juga tersedia melalui endpoint `/api/v1/confidence-interval` (dengan helper klien di `frontend/src/lib/api/client.ts`), dan hasil Wilson CI di antarmuka pengguna ditampilkan terintegrasi pada halaman `/probabilitas`.
5. Frontend merender grafik perbandingan dan tabel pendukung, disertai penjelasan penyebut dan konteks filter aktif.

## 4. Hypothesis Testing
1. Pengguna memilih uji yang didukung dan variabelnya.
2. Frontend meminta perhitungan uji.
3. Backend memvalidasi kecukupan data dan asumsi.
4. Backend mengembalikan statistik, `df` jika relevan, *p-value*, *effect size*, dan diagnostik.
5. Frontend menampilkan H0/H1, `alpha`, keputusan, dan interpretasi yang hati-hati.

## 5. Lead Time Analysis
1. Backend mengembalikan ringkasan distribusi *lead time* menurut status pembatalan.
2. Frontend merender histogram/boxplot dan ringkasan kelompok.
3. Pengguna menjalankan atau melihat hasil Mann–Whitney.
4. Tampilkan catatan peringatan uji (*caveat*): perbandingan distribusi peringkat (*rank-distribution comparison*), bukan semata-mata uji median.

## 6. Dataset Explorer
1. Meminta skema dan metadata kualitas data.
2. Menampilkan ringkasan *missingness* dan duplikasi.
3. Pengguna menerapkan filter dan paginasi.
4. Backend hanya mengembalikan halaman yang diminta beserta jumlah total.
5. Jangan pernah mengambil seluruh baris sekaligus ke dalam browser (ekspor penuh dilakukan melalui backend Excel export di sheet `Data` tanpa kolom *leakage*).

## 6A. Insight Utama, Kalkulator Risiko, Ekspor Laporan & Tentang Tim
- **Insight Utama (`/insight`):** Memanggil `GET /api/v1/insights` (selalu pada dataset lengkap, tanpa `FilterBar`) dan menampilkan kartu temuan non-teknis.
- **Kalkulator Risiko (`/kalkulator-risiko`):** Pengguna memilih `hotel`, slider `lead_time` (±30 hari), `deposit_type`, dan `market_segment`, lalu klik *Hitung peluang batal* (`POST /api/v1/risk-calculator`). Tombol ekspor aktif setelah hasil tersedia dan mengekspor profil terakhir yang disubmit.
- **Ekspor Laporan Excel/PDF:** Seluruh 7 halaman analisis memiliki tombol `Unduh Excel` dan `Unduh PDF` yang memanggil `GET /api/v1/export/{report}?format=xlsx|pdf` di backend. Angka laporan identik dengan layar karena memakai fungsi backend yang sama.
- **Tentang & Tim (`/tentang`):** Menampilkan identitas Kelompok *Antek antek Mahesa (RPL 5A)*, dosen pengampu *Dr. Muh. Asriadi AM, S.Pd., M.Pd.*, foto & role anggota, hak cipta proyek, serta atribusi dataset.

## 7. Perilaku Filter Bersama (*Shared Filter*)
Filter harus diterapkan oleh endpoint backend secara konsisten sesuai matriks filter per-endpoint pada `docs/10-API-contract.md`. Secara khusus, filter `is_canceled` **tidak** diterapkan pada modul yang membutuhkan kedua kelas *outcome* (`0` dan `1`), yaitu **Probability Analysis**, **Hypothesis Testing**, dan perbandingan **Mann–Whitney U** pada **Lead Time Analysis**. Jika `is_canceled` aktif pada state filter bersama, modul-modul tersebut harus mengabaikan/mengecualikan `is_canceled` dari permintaan API-nya dan menampilkan pemberitahuan yang jelas dalam Bahasa Indonesia mengenai populasi analisis yang aktif. Jika filter yang didukung berubah, ambil ulang (*refetch*) seluruh modul yang bergantung pada data melalui TanStack Query. Tampilkan *chip* atau ringkasan filter aktif. Aksi *reset* harus mengembalikan nilai default yang terdokumentasi.

## 8. State Error dan Kosong
- *Loading*: *skeleton* atau indikator progres.
- *Empty*: jelaskan bahwa tidak ada catatan yang cocok dengan filter saat ini.
- *Invalid*: identifikasi parameter yang tidak valid.
- *Statistical insufficiency*: jelaskan kelompok/sampel mana yang tidak mencukupi.
- *Backend unavailable*: tampilkan panduan coba lagi tanpa membocorkan detail internal.
