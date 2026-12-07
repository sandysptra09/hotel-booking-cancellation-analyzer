# Frontend — Hotel Booking Cancellation Analyzer

Antarmuka web berbahasa Indonesia untuk aplikasi analisis statistik pola pembatalan reservasi hotel (**Hotel Booking Cancellation Analyzer**).

## 1. Gambaran Umum & Tanggung Jawab

Frontend bertugas menangani routing halaman, panel filter populasi bersama, validasi skema respons API, manajemen *server state*, serta visualisasi grafik dan tabel statistik. **Seluruh perhitungan statistik deskriptif lanjutan dan inferensial tetap dilakukan di Backend FastAPI**—frontend tidak pernah menghitung ulang statistik inferensial di browser.

### Ringkasan Arsitektur (`src/`)

- `app/`: Routing Next.js App Router (8 route), metadata `title` & `description` per halaman, serta favicon `icon.png`.
- `features/`: Modul fitur (`overview`, `insights`, `risk`, `lead-time`, `dataset`, `probability`, `hypothesis`, `about`) beserta *custom hooks* TanStack Query.
- `components/`: Komponen UI `shadcn/ui` (`ui/`), shell navigasi & filter (`layout/`), serta komponen bersama (`shared/` termasuk `export-buttons.tsx`, `app-logo.tsx`, `plain-summary-box.tsx`).
- `lib/`: Klien API (`api/client.ts`, `api/extra-client.ts`), skema Zod (`schemas/`), dan utilitas pemformatan/filter (`utils/`).
- `contexts/` & `providers/`: `FilterProvider`, `UIModeProvider` (Mode Sederhana / Statistik), dan `QueryClientProvider`.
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

| Route | Modul | Tampil di Sidebar | Deskripsi |
|---|---|:-:|---|
| `/` | Ringkasan Dashboard | Ya | Mode Sederhana (*dot grid* & kesimpulan) dan Mode Statistik (KPI, grafik hotel, kualitas data) + ekspor Excel/PDF |
| `/insight` | Insight Utama | Ya | Kartu temuan utama dalam bahasa non-teknis dari dataset lengkap (`FilterBar` disembunyikan) + ekspor Excel/PDF |
| `/kalkulator-risiko` | Kalkulator Risiko | Ya | Simulasi peluang pembatalan empiris untuk profil booking terpilih (`FilterBar` disembunyikan) + ekspor Excel/PDF |
| `/analisis-lead-time` | Analisis Lead Time | Ya | Histogram distribusi `lead_time` + catatan interpretasi & uji Mann–Whitney U + ekspor Excel/PDF |
| `/eksplorasi-dataset` | Eksplorasi Dataset | Ya | Pratinjau baris terpaginasi (`25` baris/halaman), profil 32 kolom & *leakage* + ekspor Excel/PDF |
| `/tentang` | Tentang & Tim | Ya | Identitas Kelompok *Antek antek Mahesa (RPL 5A)*, dosen pengampu, foto tim, hak cipta & atribusi dataset (`FilterBar` disembunyikan) |
| `/probabilitas` | Analisis Probabilitas | Tidak *(URL langsung)* | Probabilitas empiris keseluruhan & per kategori beserta Wilson Confidence Interval + ekspor Excel/PDF |
| `/uji-hipotesis` | Uji Hipotesis & Sensitivitas | Tidak *(URL langsung)* | Uji independensi Chi-Square (`Cramér's V`) dan perbandingan sensitivitas duplikasi + ekspor Excel/PDF |

## 7. Ketergantungan terhadap Backend API

Frontend bergantung penuh pada Backend FastAPI (`/api/v1/*`) yang berjalan di `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`). Untuk pengembangan lokal:
1. Jalankan backend FastAPI terlebih dahulu (lihat [../backend/README.md](../backend/README.md)) dengan `CORS_ORIGINS=http://localhost:3000`.
2. Jalankan `npm run dev` di direktori `frontend/`.

Untuk dokumentasi lengkap proyek, metodologi statistik, dan sumber dataset, lihat [README utama proyek](../README.md).
