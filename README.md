# Hotel Booking Cancellation Analyzer

**Project Documentation Package v1.3 (Post-UAS Enhancement — Kelompok Antek antek Mahesa, RPL 5A)**

Aplikasi analisis statistik interaktif untuk mengeksplorasi pola pembatalan reservasi hotel secara deskriptif dan inferensial menggunakan **Hotel Booking Demand Dataset**, dilengkapi **Mode Sederhana / Mode Statistik**, **Kalkulator Risiko**, **Analisis Data Sendiri (Upload Dataset & Template Baku)**, **Ekspor Laporan Excel (`.xlsx`) & PDF (`.pdf`)**, serta halaman identitas tim.

- **Kelompok:** Antek antek Mahesa — Kelas **RPL 5A** (Mata Kuliah **Probabilitas dan Statistika**)
- **Dosen Pengampu:** Dr. Muh. Asriadi AM, S.Pd., M.Pd.
- **Anggota:** Mahesa Syawal Abdurahman (`2403372`), Ihsan Fathin M (`2401413`), Sandy Saputra (`2401446`)

### Akses Live (Produksi)
- **Aplikasi Web (Vercel):** https://hotel-booking-cancellation-analyzer.vercel.app
- **Backend API (Render):** https://hotel-booking-analyzer-api.onrender.com ([Health Check](https://hotel-booking-analyzer-api.onrender.com/health) | [Swagger Docs](https://hotel-booking-analyzer-api.onrender.com/docs))

> **Catatan *Cold Start*:** Backend di-host menggunakan *Render Free tier* yang menidurkan container setelah 15 menit tidak aktif. Apabila aplikasi baru dibuka setelah jeda lama, permintaan pertama memerlukan waktu ~30–50 detik untuk proses *warm-up*, lalu kembali responsif.

---

## 1. Latar Belakang & Tujuan Aplikasi

Industri perhotelan menghadapi ketidakpastian operasional akibat pembatalan reservasi (*booking cancellation*). Proyek akademik **Probabilitas dan Statistika** ini mengubah dataset historis reservasi hotel menjadi aplikasi analitik web yang transparan dan reprodusibel—**bukan** sistem prediksi *machine learning* ataupun sistem reservasi operasional.

**Tujuan utama:**
- Menyajikan ringkasan statistik deskriptif, probabilitas empiris, dan Wilson *Confidence Interval*.
- Menguji asosiasi kategorikal (uji independensi *Chi-Square* & *Cramér's V*) serta perbedaan distribusi waktu tunggu pemesanan (*Mann–Whitney U* & *rank-biserial correlation*).
- Menjaga integritas metodologis: backend sebagai sumber kebenaran tunggal perhitungan statistik, tanpa *outcome leakage*, dan dilengkapi *sensitivity analysis* terhadap duplikasi baris persis.

---

## 2. Fitur Utama (9 Route Antarmuka Bahasa Indonesia)

Aplikasi mendukung **toggle Mode Sederhana (untuk manajemen hotel) & Mode Statistik (lengkap)** serta tombol **Unduh Excel (`.xlsx`) & PDF (`.pdf`)** yang dibangun langsung di backend.

**Menu aktif pada sidebar (7 halaman):**
1. **Ringkasan Dashboard (`/`)**: Mode Sederhana (*dot grid* per 100 booking, kartu perbandingan hotel, grafik batang & kesimpulan otomatis) maupun Mode Statistik (kartu KPI lengkap, tabel breakdown hotel, cakupan tanggal kedatangan, dan indikator kualitas data).
2. **Insight Utama (`/insight`)**: Kartu temuan paling menonjol dalam bahasa non-teknis yang dihitung langsung dari dataset lengkap oleh backend.
3. **Kalkulator Risiko (`/kalkulator-risiko`)**: Simulasi peluang pembatalan empiris (`P(batal)`, Wilson 95% CI, dan kategori risiko) untuk satu profil reservasi (`hotel`, `lead_time` ±30 hari, `deposit_type`, `market_segment`).
4. **Analisis Lead Time (`/analisis-lead-time`)**: Statistik deskriptif (`ddof=1`), histogram interaktif `lead_time` beserta catatan interpretasi, *info tooltip* interaktif, serta uji non-parametrik *Mann–Whitney U* (kuartil/IQR & *rank-biserial correlation*).
5. **Eksplorasi Dataset (`/eksplorasi-dataset`)**: Pratinjau baris terpaginasi (`25` baris/halaman), metadata 32 kolom, *missingness*, penandaan *outcome leakage*, serta ekspor Excel seluruh baris terfilter tanpa kolom *leakage*.
6. **Analisis Data Sendiri (`/upload-dataset`)**: Fitur *dataset menyesuaikan aplikasi* — menyediakan tombol unduh template baku 6 kolom (`.xlsx` & `.csv`) yang bebas dimodifikasi, lalu mengunggahnya kembali untuk analisis statistik otomatis (*stateless* di memori tanpa mengubah dataset utama).
7. **Tentang & Tim (`/tentang`)**: Halaman khusus identitas kelompok **Antek antek Mahesa (RPL 5A)**, profil & foto dosen pengampu dan anggota, hak cipta proyek, serta atribusi dataset.

**Route teknis tersembunyi dari sidebar (tetap dapat diakses langsung via URL):**
8. **Analisis Probabilitas (`/probabilitas`)**: Probabilitas pembatalan empiris keseluruhan $\hat{P}(C)$ dan bersyarat $\hat{P}(C\mid G)$ menurut `hotel`, `customer_type`, `deposit_type` (eksploratori), dan `market_segment` (eksploratori) beserta Wilson CI (`90%`/`95%`/`99%`).
9. **Uji Hipotesis & Analisis Sensitivitas (`/uji-hipotesis`)**: Uji independensi *Chi-Square* (tabel observasi vs harapan, *Cramér's V*, peringatan frekuensi harapan rendah, fallback *Fisher exact* / *Monte Carlo*) serta tab **Analisis Sensitivitas Duplikasi** (`119.390` vs `87.396` baris).

---

## 3. Metodologi Statistik & Keterbatasan Analisis

- **Unit analisis**: 1 baris reservasi hotel; target outcome `is_canceled` (`1` = dibatalkan, `0` = tidak dibatalkan), $\alpha = 0{,}05$.
- **Pencegahan *Outcome Leakage***: Kolom `reservation_status` dan `reservation_status_date` dikecualikan dari seluruh analisis variabel penjelas.
- **Keterbatasan**:
  - Data historis observasional (Juli 2015 – Agustus 2017): asosiasi statistik **tidak** membuktikan hubungan sebab-akibat.
  - Terdapat `31.994` baris duplikat persis tanpa ID reservasi unik; baris tersebut dipertahankan pada dataset utama dan dievaluasi melalui *sensitivity analysis* karena berpotensi memengaruhi asumsi independensi observasi.
  - Uji *Mann–Whitney U* mengevaluasi perbedaan distribusi peringkat (bukan otomatis uji perbedaan median kecuali bentuk distribusi sebanding).

---

## 4. Dataset & Referensi Akademik

- **Publikasi Utama**: Antonio, N., de Almeida, A., & Nunes, L. (2019). *Hotel booking demand datasets*. Data in Brief, 22, 41–49.
  - Artikel ScienceDirect: https://www.sciencedirect.com/science/article/pii/S2352340918315191
- **Sumber Unduhan Praktis (Kaggle)**: https://www.kaggle.com/datasets/jessemostipak/hotel-booking-demand
- **Lokasi Lokal Standar**:
  - Dataset mentah (*read-only*, disertakan dalam *GitHub Private Repository*): `backend/data/raw/hotel_bookings.csv` (`119.390` baris, `32` kolom)
  - Artefak terproses terpisah: `backend/data/processed/`
  - Laporan kualitas data & manifest: `backend/data/reports/`
  - PDF publikasi lokal (disertakan dalam repository): [hotel-booking-demand-datasets.pdf](references/papers/hotel-booking-demand-datasets.pdf)

---

## 5. Tech Stack & Arsitektur

- **Backend**: Python `3.14.5`, FastAPI, Pydantic v2, Pandas, NumPy, SciPy, Statsmodels, OpenPyXL, ReportLab, lxml, Pytest, Uvicorn, HTTPX.
- **Frontend**: Next.js `16` (App Router), TypeScript, Tailwind CSS, shadcn/ui, Recharts, Lucide React, Zod, TanStack Query.
- **Arsitektur**: Frontend hanya menangani komposisi UI, filter bersama, validasi skema Zod, dan visualisasi. **Seluruh perhitungan statistik dan pembuatan laporan Excel/PDF dilakukan di Backend FastAPI.**

### Struktur Folder Penting

```text
hotel-booking-cancellation-analyzer/
├── README.md / .gitignore
├── docs/                          # Manual book (PDF), panduan pengujian, checklist, & referensi statistik
├── references/                    # Publikasi akademik dataset (PDF)
├── backend/
│   ├── app/
│   │   ├── main.py                # Entry point FastAPI, CORS, lifespan, error handlers
│   │   ├── core/                  # config.py, formatting.py
│   │   ├── api/v1/                # Thin domain routers (/overview, /insights, /risk-calculator, /export, ...)
│   │   ├── reports/               # builders.py & render.py (ekspor Excel .xlsx & PDF A4)
│   │   ├── schemas/responses.py   # Pydantic response models
│   │   ├── data/loader.py         # CSV loader & schema validator
│   │   └── services/              # filters, descriptive, probability, hypothesis, sensitivity
│   ├── Dockerfile                 # Container Python 3.14-slim untuk deployment produksi (Render)
│   ├── .dockerignore
│   ├── data/                      # raw/ (read-only), processed/, reports/
│   ├── scripts/                   # EDA & independent validation scripts
│   └── tests/                     # 57 unit & API integration tests (ekspor Excel/PDF & upload custom dataset)
└── frontend/
    ├── public/                    # logo.png & team/ (foto dosen dan anggota kelompok)
    └── src/
        ├── app/                   # 9 halaman route + not-found.tsx, error.tsx, global-error.tsx + icon.png + metadata per halaman
        ├── features/              # Modul fitur (overview, insights, risk, lead-time, dataset, custom-dataset, probability, hypothesis, about)
        ├── components/            # ui/ (shadcn/ui), layout/, shared/ (termasuk export-buttons & app-logo)
        ├── lib/                   # api/client.ts, schemas/, utils/
        ├── contexts/ & providers/ # FilterProvider, UIModeProvider & QueryClientProvider
        └── types/api.ts
```

---

## 6. Persyaratan Environment, Instalasi & Menjalankan Secara Lokal

> **Catatan GitHub Private Repository:**  
> Repositori ini ditujukan untuk dibagikan sebagai **GitHub Private Repository**. Anggota kelompok harus memiliki akses ke repositori tersebut sebelum melakukan *fresh clone*. Berkas `.env`, `node_modules/`, `.venv/`, dan artefak build lokal tidak disimpan di Git (dikecualikan oleh `.gitignore`).

### Prasyarat
- **Python:** `>= 3.14` (terverifikasi pada `3.14.5`)
- **Node.js & npm:** Node.js `>= 20` dan `npm`

### Ketersediaan Dataset (*Sudah Disertakan di Repository*)
1. Dataset `hotel_bookings.csv` **sudah disertakan dalam *GitHub Private Repository*** pada lokasi `backend/data/raw/hotel_bookings.csv` sehingga langsung tersedia setelah Anda melakukan *clone* (tidak perlu mengunduh ulang secara terpisah selama file tersebut ada).
2. **Sumber & Atribusi Resmi:** Antonio et al. (2019) / Kaggle: https://www.kaggle.com/datasets/jessemostipak/hotel-booking-demand.
3. **Jangan mengubah atau memodifikasi isi CSV asli.**
4. **Troubleshooting jika dataset hilang:** Apabila file terhapus atau dipindahkan, server backend akan gagal saat startup dengan `DatasetValidationError: Dataset file not found` (pulihkan file atau unduh ulang ke `backend/data/raw/hotel_bookings.csv`).

### Terminal 1 — Menjalankan Backend (`http://127.0.0.1:8000`)

**Linux / Fedora:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

**Windows (PowerShell):**
```powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Variabel environment (`backend/.env.example`):
- `DATASET_PATH=data/raw/hotel_bookings.csv`
- `MANIFEST_PATH=data/reports/data_manifest.json`
- `CORS_ORIGINS=http://localhost:3000`

### Terminal 2 — Menjalankan Frontend (`http://localhost:3000`)

Buka **terminal kedua** (jangan menutup Terminal 1):

**Linux / Fedora:**
```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

**Windows (PowerShell):**
```powershell
cd frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Variabel environment (`frontend/.env.example`):
- `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000`

### Akses Aplikasi & Pengujian
- **Frontend Aplikasi:** `http://localhost:3000`
- **Backend API Base:** `http://127.0.0.1:8000` (Swagger Docs: `http://127.0.0.1:8000/docs`, Health Check: `http://127.0.0.1:8000/health`)
- **Pengujian Backend:** `cd backend && .venv/bin/pytest -v` (Windows: `cd backend` lalu `.\.venv\Scripts\python -m pytest -v`)
- **Pemeriksaan Frontend:** `cd frontend && npx tsc --noEmit && npm run lint && npm run build`

### Troubleshooting Umum
- **Backend gagal startup (`Dataset file not found`):** Pastikan `hotel_bookings.csv` sudah diletakkan tepat di `backend/data/raw/hotel_bookings.csv`.
- **Frontend menampilkan *network error* / gagal mengambil data:** Pastikan Terminal 1 (Uvicorn) sedang aktif di port `8000`, `frontend/.env.local` sudah disalin dari `.env.example`, dan `CORS_ORIGINS` di `backend/.env` berisi `http://localhost:3000`.
- **Gagal membuat venv atau menginstal `requirements.txt`:** Pastikan versi Python yang aktif adalah `>= 3.14` (`python3 --version` atau `py -3.14 --version`).
- **Port `8000` atau `3000` sudah dipakai:** Hentikan proses lama yang masih menggunakan port tersebut sebelum menyalakan server kembali.

### Deployment Produksi (Vercel + Render)
- **Backend (Render — Web Service / Docker):**
  - Branch: `master`, Root Directory: `backend/`, Runtime: `Docker` (`backend/Dockerfile`, Python `3.14-slim`).
  - Environment Variable: `CORS_ORIGINS=https://hotel-booking-cancellation-analyzer.vercel.app,http://localhost:3000`.
- **Frontend (Vercel — Next.js):**
  - Branch: `master`, Root Directory: `frontend/`, Framework: `Next.js`.
  - Environment Variable: `NEXT_PUBLIC_API_BASE_URL=https://hotel-booking-analyzer-api.onrender.com`.

---

## 7. Daftar Endpoint API (`/api/v1`)

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/health` | Health check layanan backend |
| `GET` | `/api/v1/overview` | Ringkasan KPI, breakdown hotel, rentang tanggal, anomali |
| `GET` | `/api/v1/probability` | Probabilitas pembatalan keseluruhan & per kategori + Wilson CI |
| `GET` | `/api/v1/confidence-interval` | Wilson CI untuk kelompok target tertentu |
| `GET` | `/api/v1/hypothesis/chi-square` | Uji independensi Chi-Square, Cramér's V, peringatan asumsi |
| `GET` | `/api/v1/hypothesis/mann-whitney` | Uji Mann–Whitney U untuk `lead_time` & *rank-biserial correlation* |
| `GET` | `/api/v1/distributions` | Ringkasan distribusi numerik (histogram) & kategorikal |
| `GET` | `/api/v1/dataset` | Pratinjau baris dataset terfilter & terpaginasi |
| `GET` | `/api/v1/dataset/metadata` | Skema kolom, *missingness*, status *leakage*, dan manifest |
| `GET` | `/api/v1/sensitivity/duplicates` | Perbandingan sensitivitas dataset utama vs tanpa duplikat sementara |
| `GET` | `/api/v1/insights` | Ringkasan temuan utama (insight) dalam bahasa sederhana dari dataset lengkap |
| `POST` | `/api/v1/risk-calculator` | Estimasi peluang pembatalan empiris & Wilson CI 95% untuk satu profil booking |
| `GET` | `/api/v1/export/{report}` | Unduh laporan analisis dalam format Excel (`?format=xlsx`) atau PDF (`?format=pdf`) |
| `GET` | `/api/v1/custom-dataset/template` | Unduh template dataset baku 6 kolom (`?format=xlsx` atau `?format=csv`) yang siap dimodifikasi |
| `POST` | `/api/v1/custom-dataset/analyze` | Validasi & analisis statistik *stateless* di memori untuk file unggahan `.xlsx` / `.csv` |

Dokumentasi interaktif Swagger/OpenAPI tersedia di `http://localhost:8000/docs` saat backend berjalan.

---

## 8. Navigasi Dokumentasi Proyek

Seluruh dokumentasi proyek tersedia dalam Bahasa Indonesia pada direktori berikut:

- **Manual Book Pengguna (`docs/manual-book/`):**
  - [Manual Book — Akses Online (Deploy Vercel + Render)](docs/manual-book/Manual_Book_Akses_Online_-_Hotel_Booking_Cancellation_Analyzer.pdf): Panduan lengkap penggunaan aplikasi versi online tanpa instalasi (`14` halaman, mencakup tautan produksi, catatan *cold start*, dan *troubleshooting* online).
  - [Manual Book — Akses Lokal (Lengkap dengan Screenshot)](docs/manual-book/Manual_Book_Akses_Lokal_-_Hotel_Booking_Cancellation_Analyzer.pdf): Panduan instalasi dan penggunaan aplikasi secara lokal di komputer sendiri (`25` halaman, dilengkapi tangkapan layar tiap halaman).
- **Panduan Pengujian & Checklist (`docs/panduan-pengujian/` & `docs/TESTING-CHECKLIST.md`):**
  - [Testing Checklist Terpusat](docs/TESTING-CHECKLIST.md): Lembar verifikasi end-to-end (`60` skenario) untuk seluruh fitur, angka statistik, responsivitas, dan 13 endpoint API.
  - [00 — Panduan Umum Pengujian Aplikasi](docs/panduan-pengujian/00-panduan-pengujian.md): Persiapan environment, startup aplikasi, navigasi, dan aturan `FilterBar`.
  - [01 — Panduan Pengujian Dashboard Overview](docs/panduan-pengujian/01-dashboard-overview.md): Pengujian KPI utama, grafik hotel, anomali, dan *EmptyState* pada `/`.
  - [02 — Panduan Pengujian Analisis Probabilitas](docs/panduan-pengujian/02-analisis-probabilitas.md): Pengujian probabilitas empiris keseluruhan & per kategori pada `/probabilitas`.
  - [03 — Panduan Pengujian Confidence Interval](docs/panduan-pengujian/03-confidence-interval.md): Pengujian Wilson CI (`90%`/`95%`/`99%`) yang terintegrasi pada `/probabilitas`.
  - [04 — Panduan Pengujian Uji Hipotesis](docs/panduan-pengujian/04-uji-hipotesis.md): Pengujian Chi-Square, *Fisher/Monte Carlo*, *Cramér's V*, serta kasus `HTTP 422` pada `/uji-hipotesis`.
  - [05 — Panduan Pengujian Analisis Lead Time](docs/panduan-pengujian/05-analisis-lead-time.md): Pengujian histogram `lead_time` dan uji Mann–Whitney U pada `/analisis-lead-time`.
  - [06 — Panduan Pengujian Eksplorasi Dataset](docs/panduan-pengujian/06-eksplorasi-dataset.md): Pengujian pratinjau terpaginasi, profil 32 kolom, *missing values*, dan *leakage* pada `/eksplorasi-dataset`.
  - [07 — Panduan Pengujian Analisis Sensitivitas](docs/panduan-pengujian/07-analisis-sensitivitas.md): Pengujian perbandingan dataset penuh vs deduplikasi sementara pada `/uji-hipotesis`.
- **Referensi Statistik & Implementasi Backend (`docs/referensi-statistik/`):**
  - [01 — Landasan Metodologi dan Data](docs/referensi-statistik/01-landasan-metodologi-dan-data.md): Desain observasional, target `is_canceled`, 31 vs 32 kolom, *missing values*, *data leakage*, dan kebijakan *exact duplicates*.
  - [02 — Statistik Deskriptif dan Probabilitas](docs/referensi-statistik/02-statistik-deskriptif-dan-probabilitas.md): Mean, median, IQR, standar deviasi (`ddof=1`), probabilitas empiris, dan Wilson *Confidence Interval*.
  - [03 — Uji Chi-Square, Fisher's Exact Test, Monte Carlo Chi-Square, dan Cramér's V](docs/referensi-statistik/03-uji-chi-square-fisher-monte-carlo-cramers-v.md): Uji asosiasi kategorikal, pemeriksaan *expected counts*, mekanisme *fallback*, *effect size*, dan penanganan *p-value underflow*.
  - [04 — Uji Mann–Whitney U dan Rank-Biserial Correlation](docs/referensi-statistik/04-mann-whitney-dan-rank-biserial.md): Uji peringkat non-parametrik `lead_time`, metode *exact* vs *asymptotic* (*ties* & *continuity correction*), serta arah tanda $r_{rb}$.
  - [05 — Sensitivitas Duplikasi dan Arsitektur API](docs/referensi-statistik/05-sensitivitas-duplikasi-dan-arsitektur-api.md): Perbandingan dataset penuh vs deduplikasi sementara, arsitektur backend/frontend, dan pemetaan endpoint API.

---

## 9. Lisensi

- **Kode Sumber Aplikasi:** Dirilis di bawah [MIT License](LICENSE) — © 2026 Kelompok Antek antek Mahesa (RPL 5A).
- **Dataset & Publikasi Asli:** *Hotel Booking Demand Dataset* (`backend/data/raw/hotel_bookings.csv`) tetap tunduk pada lisensi dan atribusi penulis aslinya: Antonio, N., de Almeida, A., & Nunes, L. (2019), *Data in Brief 22*, 41–49 (**CC BY 4.0**).
