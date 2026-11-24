# Frontend — Hotel Booking Cancellation Analyzer

Antarmuka web berbahasa Indonesia untuk aplikasi analisis statistik pola pembatalan reservasi hotel (**Hotel Booking Cancellation Analyzer**).

## 1. Gambaran Umum & Tanggung Jawab

Frontend bertugas menangani routing halaman, panel filter populasi bersama, validasi skema respons API, manajemen *server state*, serta visualisasi grafik dan tabel statistik. **Seluruh perhitungan statistik deskriptif lanjutan dan inferensial tetap dilakukan di Backend FastAPI**—frontend tidak pernah menghitung ulang statistik inferensial di browser.

### Ringkasan Arsitektur (`src/`)

- `app/`: Routing Next.js App Router dan komposisi halaman tipis.
- `features/`: Modul fitur (`overview`, `probability`, `hypothesis`, `lead-time`, `dataset`) beserta *custom hooks* TanStack Query.
- `components/`: Komponen UI `shadcn/ui` (`ui/`), shell navigasi & filter (`layout/`), serta komponen bersama (`shared/`).
- `lib/`: Klien API (`api/client.ts`), skema Zod (`schemas/api.ts`), dan utilitas pemformatan/filter (`utils/`).
- `contexts/` & `providers/`: `FilterProvider` dan `QueryClientProvider`.
- `types/`: Tipe TypeScript yang diinferensi dari skema Zod.

## 2. Teknologi yang Digunakan

Berdasarkan [package.json](./package.json):
- **Framework**: Next.js `16.4.6` (App Router) & React `19.3.0`
- **Bahasa**: TypeScript `^5`
- **Styling & Komponen**: Tailwind CSS `4.3.3`, `shadcn/ui` (`base-nova`), Lucide React (`^1.75.0`)
- **Tipografi**: `Plus Jakarta Sans` & `JetBrains Mono` (`next/font/google`)
- **Visualisasi**: Recharts (`^3.11.0`)
- **Data Fetching & Validasi**: TanStack Query (`^5.108.0`) & Zod (`^4.6.7`)

## 3. Prasyarat & Instalasi

- **Runtime**: Node.js `>= 20` dan `npm`

```bash
cd frontend
npm install
```

## 4. Konfigurasi Environment Variable

Salin [`.env.example`](./.env.example) menjadi `.env.local`:

```bash
cp .env.example .env.local
```

Variabel yang digunakan:
- `NEXT_PUBLIC_API_BASE_URL`: URL dasar Backend FastAPI (default lokal: `http://localhost:8000`).

## 5. Perintah Menjalankan & Memeriksa Aplikasi

Sesuai skrip pada [package.json](./package.json):

- **Development server** (`http://localhost:3000`):
  ```bash
  npm run dev
  ```
- **Production build & start**:
  ```bash
  npm run build
  npm run start
  ```
- **Lint & Type-check**:
  ```bash
  npm run lint
  npx tsc --noEmit
  ```

## 6. Daftar Halaman Frontend

| Route | Modul | Deskripsi |
|---|---|---|
| `/` | Ringkasan Dashboard | KPI total reservasi, status pembatalan, breakdown per hotel, dan ringkasan kualitas data |
| `/probabilitas` | Analisis Probabilitas | Probabilitas empiris keseluruhan & per kategori beserta Wilson Confidence Interval |
| `/uji-hipotesis` | Uji Hipotesis & Sensitivitas | Uji independensi Chi-Square (`Cramér's V`) dan perbandingan sensitivitas duplikasi |
| `/analisis-lead-time` | Analisis Lead Time | Histogram distribusi `lead_time` dan uji non-parametrik Mann–Whitney U |
| `/eksplorasi-dataset` | Eksplorasi Dataset | Pratinjau baris terpaginasi (`25` baris/halaman) serta metadata skema & *leakage* |

## 7. Ketergantungan terhadap Backend API

Frontend bergantung penuh pada Backend FastAPI (`/api/v1/*`) yang berjalan di `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`). Untuk pengembangan lokal:
1. Jalankan backend FastAPI terlebih dahulu (lihat [../backend/README.md](../backend/README.md)) dengan `CORS_ORIGINS=http://localhost:3000`.
2. Jalankan `npm run dev` di direktori `frontend/`.

Untuk dokumentasi lengkap proyek, metodologi statistik, dan sumber dataset, lihat [README utama proyek](../README.md).
