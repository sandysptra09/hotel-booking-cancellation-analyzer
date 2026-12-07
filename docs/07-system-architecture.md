# 07 — Arsitektur Sistem

## 1. Arsitektur Tingkat Tinggi

```text
Browser
  |
  v
Next.js Frontend
  |  HTTP/JSON
  v
FastAPI Backend
  |
  +--> Data Loader / Validator
  |
  +--> Shared Filter Service
  |
  +--> Descriptive Statistics
  |
  +--> Probability + Confidence Intervals
  |
  +--> Hypothesis Testing
  |
  +--> Sensitivity Analysis (Full vs Temporary Deduplicated)
  |
  +--> Dataset Metadata / Pagination
  |
  +--> Insights & Risk Calculator
  |
  +--> Report Builders & Export (Excel .xlsx / PDF A4)
  |
  v
CSV Dataset (read-only input)
```

## 2. Pilihan Teknologi

### Frontend
- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui (fondasi komponen UI; tidak mengubah batas tanggung jawab frontend/backend)
- Recharts (visualisasi statistik)
- Lucide Icons
- Zod (validasi skema)
- TanStack Query (*server state* dan pengambilan data)

### Backend
- Python
- FastAPI
- Pydantic
- Pandas
- NumPy
- SciPy
- Statsmodels
- OpenPyXL, ReportLab, lxml (ekspor laporan Excel `.xlsx` & PDF A4)

### Kualitas (*Quality*)
- Pytest
- Playwright (pengujian tingkat browser, jika tersedia)
- Pemeriksaan ESLint / TypeScript
- Git

## 3. Struktur Repositori Aktual

Pohon direktori berikut mencerminkan struktur aktual yang telah diimplementasikan pada proyek:

```text
hotel-booking-cancellation-analyzer/
├── AGENTS.md
├── README.md
├── docs/
│   ├── 00-project-overview.md ... 12-development-roadmap.md
│   ├── TESTING-CHECKLIST.md
│   ├── panduan-pengujian/
│   │   ├── 00-panduan-pengujian.md
│   │   ├── 01-dashboard-overview.md
│   │   ├── 02-analisis-probabilitas.md
│   │   ├── 03-confidence-interval.md
│   │   ├── 04-uji-hipotesis.md
│   │   ├── 05-analisis-lead-time.md
│   │   ├── 06-eksplorasi-dataset.md
│   │   └── 07-analisis-sensitivitas.md
│   └── referensi-statistik/
│       ├── 01-landasan-metodologi-dan-data.md
│       ├── 02-statistik-deskriptif-dan-probabilitas.md
│       ├── 03-uji-chi-square-fisher-monte-carlo-cramers-v.md
│       ├── 04-mann-whitney-dan-rank-biserial.md
│       └── 05-sensitivitas-duplikasi-dan-arsitektur-api.md
├── tasks/
├── .agents/
│   ├── rules/
│   └── skills/
├── references/
│   └── papers/
│       └── hotel-booking-demand-datasets.pdf
├── frontend/
│   ├── public/                # logo.png & team/ (foto dosen dan anggota kelompok)
│   ├── src/
│   │   ├── app/               # 8 halaman rute Next.js App Router + icon.png + metadata per halaman
│   │   ├── components/        # ui/ (shadcn/ui), layout/, shared/ (termasuk export-buttons & app-logo)
│   │   ├── contexts/          # FilterContext & UIModeContext (Mode Sederhana / Statistik)
│   │   ├── features/          # overview, insights, risk, lead-time, dataset, probability, hypothesis, about
│   │   ├── lib/               # api/client.ts, api/extra-client.ts, schemas/, utils/
│   │   ├── providers/         # QueryClientProvider
│   │   └── types/             # Tipe TypeScript dari skema Zod
│   └── package.json
└── backend/
    ├── app/
    │   ├── main.py            # Entrypoint FastAPI, CORS, lifespan, error handlers
    │   ├── api/
    │   │   ├── dependencies.py
    │   │   └── v1/            # router, overview, insights, risk, probability, hypothesis, distributions, dataset, sensitivity, export
    │   ├── core/              # config.py, formatting.py
    │   ├── data/              # loader.py (CSV loader/validator)
    │   ├── reports/           # builders.py & render.py (ekspor Excel .xlsx & PDF A4)
    │   ├── schemas/           # responses.py (Pydantic v2)
    │   └── services/          # filters, descriptive, probability, hypothesis, sensitivity
    ├── data/                  # Artefak data lokal (raw/ read-only, processed/, reports/)
    ├── scripts/               # Skrip EDA & validasi independen
    ├── tests/                 # Unit & integration tests (50 tests)
    ├── requirements.txt
    └── pyproject.toml
```

## 4. Tanggung Jawab Modul Backend
- `app/data/loader.py`: pemuatan CSV Python, pemeriksaan skema, pembacaan manifest dari `backend/data/` (tidak pernah memutasikan file mentah)
- `data/raw/`, `data/processed/`, `data/reports/`: artefak data lokal yang dipisahkan dari kode sumber Python
- `services/filters.py`: validasi/penerapan filter bersama
- `services/descriptive.py`: ringkasan deskriptif, histogram, dan penghitungan anomali
- `services/probability.py`: proporsi empiris dan Wilson *confidence interval*
- `services/hypothesis.py`: perhitungan chi-square (beserta fallback Fisher/Monte Carlo) dan Mann–Whitney U
- `services/sensitivity.py`: perbandingan sensitivitas duplikasi (*full dataset* vs *deduplicated temporary*)
- `api/v1/`: route HTTP (termasuk `insights`, `risk`, dan `export`) dan pengkabelan dependensi
- `reports/`: pembangun struktur laporan (`builders.py`) yang memanggil handler API yang sama dan perender Excel/PDF (`render.py`)
- `schemas/responses.py`: model respons Pydantic v2
- `core/`: pengaturan (`config.py`) dan pemformatan *p-value* anti-underflow (`formatting.py`)

## 5. Tanggung Jawab Frontend
- Routing halaman dan tata letak (UI dalam Bahasa Indonesia sesuai `docs/09-UI-UX-guidelines.md`)
- State filter bersama dan caching/fetching *server-state* TanStack Query
- Klien API, kontrak respons bertipe, dan validasi skema Zod
- Komponen shadcn/ui, visualisasi Recharts, Lucide Icons, tabel, dan komponen hasil penjelas
- State *loading*, *empty*, dan *error*
- Tidak ada komputasi statistik inferensial di browser

## 6. Siklus Hidup Data
Load → validate → normalize supported types → retain raw frame → apply request filters → select complete cases per analysis → calculate → serialize result. Jangan memutasikan *raw source frame*.

## 7. Konfigurasi
Gunakan variabel environment seperti:
- `DATASET_PATH`
- `CORS_ORIGINS`
- `NEXT_PUBLIC_API_BASE_URL`

Sediakan file `.env.example` tanpa secret. Jangan pernah melakukan commit `.env` atau dataset jika dikecualikan oleh kebijakan proyek.

## 8. Deployment
Deployment bersifat opsional. Pengaturan yang umum adalah Vercel untuk Next.js dan host yang mendukung Python untuk FastAPI. Konfirmasikan ketersediaan file, penyimpanan persisten, dan lisensi/ukuran dataset sebelum memilih host.
