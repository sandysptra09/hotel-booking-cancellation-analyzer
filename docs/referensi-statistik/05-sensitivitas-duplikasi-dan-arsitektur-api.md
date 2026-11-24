# 05 — Sensitivitas Duplikasi dan Arsitektur API

Dokumen ini membahas dua aspek penting dalam proyek **Hotel Booking Cancellation Analyzer**: (1) **analisis sensitivitas duplikasi** untuk mengevaluasi dampak baris duplikat persis (*exact duplicates*) terhadap temuan statistik, dan (2) **arsitektur end-to-end backend dan frontend**, kontrak 10 endpoint API, validasi, pengujian, serta batasan sistem.

---

## A. Konsep Duplikasi dalam Dataset

- **Apa itu *exact duplicate row*?** Baris observasi yang memiliki nilai identik di seluruh 32 kolom terhadap baris lain yang sudah muncul sebelumnya (`df.duplicated(keep="first")`).
- **Perbedaan dengan transaksi berbeda yang kebetulan sama:** Dua tamu berbeda atau satu agen yang memesan beberapa kamar untuk rombongan pada tanggal yang sama, tipe kamar sama, tarif sama, dan `lead_time` sama akan menghasilkan baris yang identik di semua kolom.
- **Ketiadaan *unique booking identifier*:** Dataset `hotel_bookings.csv` **tidak memiliki kolom ID reservasi unik** (seperti `booking_id`). Akibatnya, tidak ada cara deterministik untuk membedakan apakah baris identik tersebut adalah **pemesanan grup/berulang yang sah** atau **duplikasi pencatatan teknis** (*logging duplicates*). Oleh karena itu, kemunculan duplikat baris **tidak otomatis membuktikan kesalahan pencatatan**.
- **Potensi dampak statistik:** Jika duplikat berasal dari pencatatan ganda, retensi baris duplikat dapat melanggar asumsi **independensi observasi**, menggelembungkan ukuran sampel ($n$), mempersempit interval kepercayaan secara semu, menggeser proporsi empiris, serta memperbesar nilai $\chi^2$, Cramér's V, atau statistik $U$.
- **Mengapa tidak dihapus otomatis:** Menghapus seluruh baris duplikat secara otomatis berisiko membuang transaksi pemesanan grup yang sah dan menimbulkan *selection bias*.

---

## B. Kondisi Aktual Dataset

Berdasarkan hasil pemeriksaan `get_temporary_deduplicated()` di [loader.py](../../backend/app/data/loader.py#L78-L88) dan [data-quality-report.md](../../backend/data/reports/data-quality-report.md):

| Kondisi Dataset | Jumlah Baris | Persentase dari Total Awal | Cancellation Rate (`is_canceled = 1`) |
| :--- | :---: | :---: | :---: |
| **Dataset Penuh (*Full Dataset*)** | `119.390` | `100,00%` | `44.224 / 119.390` = **37,04%** (`0,370416`) |
| **Dataset Deduplikasi Sementara (*Deduplicated Temporary*)** | `87.396` | `73,20%` | `24.025 / 87.396` = **27,49%** (`0,274898`) |
| **Baris Duplikat Tambahan (*Exact Duplicate Extra Rows*)** | `31.994` | `26,80%` | — |

- Analisis deduplikasi dijalankan pada **salinan sementara** (*temporary deduplicated copy*) sebagai analisis sensitivitas terpisah.
- Berkas CSV mentah `backend/data/raw/hotel_bookings.csv` bersifat **read-only** dan tidak pernah dimodifikasi.
- **Dataset utama tetap mempertahankan seluruh 119.390 baris**; dataset deduplikasi tidak menggantikan dataset utama.

---

## C. Metodologi Analisis Sensitivitas

### 1. Tujuan dan Definisi Skenario

Analisis sensitivitas ([sensitivity.py](../../backend/app/services/sensitivity.py)) membandingkan serangkaian uji inti (`_run_core_suite`) pada dua skenario:
1. **`full_dataset`:** Seluruh `119.390` observasi pada dataset utama.
2. **`deduplicated_temporary`:** Salinan sementara `87.396` baris unik hasil `df.drop_duplicates(keep="first")`.

### 2. Definisi Selisih ($\Delta$) dan Perbandingan Aktual

Selisih (`differences`) pada `compute_duplicate_sensitivity_report()` dihitung secara konsisten dari angka presisi penuh (*unrounded*) menggunakan definisi:

$$\Delta = \text{Full Dataset} - \text{Deduplicated Dataset}$$

| Metrik yang Dibandingkan | Full Dataset (`n=119.390`) | Deduplicated Temporary (`n=87.396`) | $\Delta = \text{Full} - \text{Dedup}$ |
| :--- | :---: | :---: | :---: |
| **Jumlah Observasi (`sample_size`)** | `119.390` | `87.396` | **`+31.994`** |
| **Overall Cancellation Rate** | `0,370416` (**37,04%**) | `0,274898` (**27,49%**) | **`+0,095518`** (+9,55 poin %) |
| **Cramér's V (`hotel`)** | `0,136531` (**0,1365**) | `0,071596` (**0,0716**) | **`+0,064935`** |
| **Cramér's V (`customer_type`)** | `0,136439` (**0,1364**) | `0,127072` (**0,1271**) | **`+0,009367`** |
| **Rank-Biserial (`lead_time`)** | `0,378513` (**0,3785**) | `0,292642` (**0,2926**) | **`+0,085871`** |

*(Sumber presisi penuh: [sensitivity_analysis_phase02.json](../../backend/data/reports/sensitivity_analysis_phase02.json) dan `compute_duplicate_sensitivity_report()`).*

Perubahan nilai $\Delta$ bukan bukti bahwa salah satu skenario pasti mutlak benar, melainkan menunjukkan **seberapa sensitif** temuan statistik terhadap keputusan penanganan duplikasi. Tidak ada dasar pula untuk menyimpulkan bahwa duplikasi *menyebabkan* pembatalan secara kausal.

---

## D. Interpretasi Hasil Sensitivitas

1. **Penurunan *Cancellation Rate* (`37,04%` $\to$ `27,49%`, $\Delta = +0{,}0955$):** Dari `31.994` baris duplikat tambahan, `20.199` di antaranya berstatus `is_canceled = 1` (`44.224 - 24.025`). Artinya, banyak baris identik (misalnya blok pemesanan grup atau pemesanan berulang yang batal bersamaan) terkonsentrasi pada kelas pembatalan, khususnya di `City Hotel` (`33.102` $\to$ `16.049` dibatalkan).
2. **Penurunan Asosiasi `hotel` (`0,1365` $\to$ `0,0716`, $\Delta = +0{,}0649$):** Asosiasi jenis hotel dengan pembatalan melemah hampir separuhnya setelah deduplikasi sementara, meskipun tetap signifikan secara statistik ($p \approx 1{,}97 \times 10^{-99}$).
3. **Stabilitas Relatif `customer_type` (`0,1364` $\to$ `0,1271`, $\Delta = +0{,}0094$):** Asosiasi `customer_type` relatif paling stabil terhadap penghapusan duplikat.
4. **Penurunan Efek `lead_time` (`0,3785` $\to$ `0,2926`, $\Delta = +0{,}0859$):** Arah positif tetap konsisten (`canceled` berperingkat lebih tinggi; median `80` hari vs `38` hari pada data terdeduplikasi), tetapi besar efeknya berkurang.
5. **Transparansi Pelaporan:** Menampilkan kedua skenario secara berdampingan memungkinkan pembaca melihat batas atas dan batas bawah sensitivitas tanpa mengklaim bahwa dataset deduplikasi adalah satu-satunya data yang benar.

---

## E. Arsitektur Backend

Backend dibangun menggunakan **FastAPI** dengan pola pemisahan tanggung jawab berlapis (*layered architecture*) dan tanpa database (CSV dimuat ke memori saat startup via `lifespan` di [main.py](../../backend/app/main.py#L25-L31)).

```mermaid
flowchart LR
    FE["Next.js Frontend\n(TanStack Query + Recharts)"] -->|"HTTP GET + Query Params"| API["FastAPI Routes\n(/api/v1/* & /health)"]
    API -->|"Validasi Query & Enum"| FLT["Shared Filter Service\n(filters.py)"]
    CSV[("hotel_bookings.csv\n(Read-Only)")] -->|"Startup Lifespan"| LDR["Data Loader & Validator\n(loader.py)"]
    LDR -->|"app.state.dataset\n(In-Memory DataFrame)"| API
    FLT -->|"Salinan DataFrame Terfilter"| SRV["Statistical Services\n(descriptive, probability,\nhypothesis, sensitivity)"]
    SRV -->|"format_p_value_info()\n(formatting.py)"| SCH["Pydantic v2 Schemas\n(responses.py)"]
    SCH -->|"JSON Response Envelope"| FE
```

**Alur Request End-to-End:**
1. Frontend mengirim `HTTP GET` beserta parameter filter opsional ke endpoint `/api/v1/*`.
2. FastAPI memvalidasi tipe parameter melalui dependency `parse_filters()` ([dependencies.py](../../backend/app/api/dependencies.py#L40-L58)).
3. `apply_safe_filters()` memanggil `apply_filters()` ([filters.py](../../backend/app/services/filters.py)) di atas `app.state.dataset` tanpa memodifikasi sumber asli.
4. Service statistik terkait (`descriptive`, `probability`, `hypothesis`, atau `sensitivity`) menghitung hasil dari salinan terfilter.
5. `format_p_value_info()` ([formatting.py](../../backend/app/core/formatting.py)) memformat *p-value* dan menangani *underflow*.
6. Skema Pydantic v2 ([responses.py](../../backend/app/schemas/responses.py)) memvalidasi struktur `ApiEnvelope` (`sample_size`, `excluded_missing_count`, `filters_applied`, `generated_at`, `data`) sebelum dikembalikan sebagai JSON.

---

## F. Seluruh 10 API Endpoints Aktual

Seluruh daftar di bawah ini terverifikasi langsung dari skema OpenAPI `app.openapi()` dan route di `backend/app/api/v1/`:

| No | Method & Endpoint | Tujuan | Query Parameters Aktual | Bentuk Response Utama | Handler Route & Service | Peran di UI |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `GET /health` | Health check layanan API. | — | `{"status": "ok"}` | `main.py` (`health`) | Monitoring kesiapan backend. |
| 2 | `GET /api/v1/overview` | Ringkasan KPI, breakdown hotel, rentang tanggal, & anomali. | Shared filters (`hotel`, `is_canceled`, `customer_type`, `deposit_type`, `market_segment`, `lead_time_min`, `lead_time_max`). | `OverviewResponse` (`total_bookings`, `cancellation_rate`, `hotel_breakdown`, `anomalies`) | `api/v1/overview.py` + `descriptive.py` | Halaman Utama (`/`, `OverviewPanel`). |
| 3 | `GET /api/v1/probability` | Probabilitas empiris & Wilson CI keseluruhan + per grup. | `group_by`, `confidence_level` (`0<x<1`, default `0.95`), shared filters (`is_canceled` **ditolak**). | `ProbabilityResponse` (`overall`, `groups[]` dengan `ci_lower`, `ci_upper`) | `api/v1/probability.py` + `probability.py` | Halaman `/probabilitas` (`ProbabilityPanel`). |
| 4 | `GET /api/v1/confidence-interval` | Wilson CI untuk populasi atau 1 nilai kategori spesifik. | `group_by`, `group_value`, `confidence_level`, shared filters (`is_canceled` **ditolak**). | `ConfidenceIntervalResponse` (`result`: `ProportionCI`) | `api/v1/probability.py` + `probability.py` | Endpoint kontrak spesifik CI (di UI terintegrasi di `/probabilitas`). |
| 5 | `GET /api/v1/hypothesis/chi-square` | Uji Chi-Square / Fisher / Monte Carlo & Cramér's V. | `variable` (wajib), `alpha` (default `0.05`), shared filters (`is_canceled` **ditolak**). | `ChiSquareResponse` (`method`, `observed`, `expected`, `chi2_statistic`, `cramers_v`, `p_value_display`) | `api/v1/hypothesis.py` + `hypothesis.py` | Halaman `/uji-hipotesis` (`ChiSquarePanel`). |
| 6 | `GET /api/v1/hypothesis/mann-whitney` | Uji Mann–Whitney U & *rank-biserial* untuk `lead_time`. | `target_metric` (`lead_time`), `alternative`, `alpha`, shared filters (`is_canceled` **ditolak**). | `MannWhitneyResponse` (`groups`, `u_statistic`, `effect_size`, `log10_p_value`) | `api/v1/hypothesis.py` + `hypothesis.py` | Halaman `/analisis-lead-time` (`MannWhitneyPanel`). |
| 7 | `GET /api/v1/distributions` | Ringkasan & histogram numerik atau frekuensi kategori. | `variable` (wajib), `bins` (`5`–`100`, default `20`), shared filters. | `DistributionResponse` (`kind`, `numeric_summary`, `bins` / `categories`) | `api/v1/distributions.py` + `descriptive.py` | Halaman `/analisis-lead-time` (`DistributionPanel`). |
| 8 | `GET /api/v1/dataset` | Pratinjau baris dataset terpaginasi. | `page` ($\ge 1$), `page_size` (`1`–`100`, default `25`), shared filters. | `DatasetPageResponse` (`items`, `page`, `total_records`, `total_pages`) | `api/v1/dataset.py` + `filters.py` | Halaman `/eksplorasi-dataset` (`PreviewPanel`). |
| 9 | `GET /api/v1/dataset/metadata` | Profil 32 kolom, missingness, `is_leakage`, anomali, & manifest. | — | `DatasetMetadataResponse` (`columns[]`, `anomalies`, `manifest`) | `api/v1/dataset.py` + `descriptive.py` | Halaman `/eksplorasi-dataset` (`MetadataPanel`). |
| 10 | `GET /api/v1/sensitivity/duplicates` | Perbandingan `full_dataset` vs `deduplicated_temporary` & `differences`. | — | `SensitivityResponse` (`deduplication_info`, `full_dataset`, `deduplicated_temporary`, `differences`) | `api/v1/sensitivity.py` + `sensitivity.py` | Halaman `/uji-hipotesis` (`SensitivityPanel`). |

---

## G. Kontrak API, Validasi, dan Penanganan Error

- **Pydantic Schemas & Validasi Input:** Enum (`GroupByVariable`, `MannWhitneyMetric`, `AlternativeType`, `DistributionVariable`) dan batas numerik (`Query(gt=0.0, lt=1.0)` untuk `alpha`/`confidence_level`, `ge=5, le=100` untuk `bins`) divalidasi otomatis oleh FastAPI/Pydantic.
- **Perbedaan HTTP `400`, `404`, `422`, dan `500` sesuai implementasi aktual:**
  - **`400 Bad Request`:** Dilempar oleh `apply_safe_filters()` saat `FilterValidationError` terjadi (misalnya mengirim `is_canceled` ke endpoint berparameter `allow_is_canceled=False`, `lead_time_min > lead_time_max`, atau kategori filter tidak dikenal), serta pada `/confidence-interval` jika `group_by` dan `group_value` tidak berpasangan.
  - **`404 Not Found`:** Dilempar oleh `/confidence-interval` ketika `group_value` tidak ditemukan pada kolom `group_by`.
  - **`422 Unprocessable Entity`:** Validasi parameter FastAPI standar **atau** `StatisticalCalculationError` dari service (misalnya tabel kontingensi degenerat $< 2$ level, kelompok kosong pada Mann–Whitney, atau kolom *leakage*).
  - **`500 Internal Server Error`:** Ditangani oleh `unhandled_exception_handler` di `main.py` dengan pesan generik `"An unexpected internal error occurred."` tanpa mengekspos *stack trace* atau *path* lokal.
- **CORS:** Dikonfigurasi via `CORSMiddleware` dengan `allow_methods=["GET"]` dan `allow_origins` dari environment variable `CORS_ORIGINS`.
- **Single Source of Truth:** Frontend tidak menghitung ulang uji statistik atau CI karena seluruh logika SciPy/Statsmodels/NumPy terpusat di backend.

**Contoh Request & Response Ringkas Aktual (`GET /api/v1/overview`):**
```json
{
  "sample_size": 119390,
  "excluded_missing_count": 0,
  "filters_applied": {},
  "generated_at": "2026-11-24T00:00:00+00:00",
  "data": {
    "total_bookings": 119390,
    "canceled_bookings": 44224,
    "not_canceled_bookings": 75166,
    "cancellation_rate": 0.37041628277075134
  }
}
```

---

## H. Arsitektur Frontend dan Integrasi

Frontend dibangun menggunakan **Next.js App Router** (`next` `16.4.6`, `react` `19.3.0`, TypeScript) sebagai penyaji hasil backend:
- **Lima Halaman UI Aktual:**
  1. `/` ([page.tsx](../../frontend/src/app/page.tsx)) $\to$ `OverviewPanel`
  2. `/probabilitas` ([probabilitas/page.tsx](../../frontend/src/app/probabilitas/page.tsx)) $\to$ `ProbabilityPanel`
  3. `/uji-hipotesis` ([uji-hipotesis/page.tsx](../../frontend/src/app/uji-hipotesis/page.tsx)) $\to$ `ChiSquarePanel`, `SensitivityPanel`
  4. `/analisis-lead-time` ([analisis-lead-time/page.tsx](../../frontend/src/app/analisis-lead-time/page.tsx)) $\to$ `DistributionPanel`, `MannWhitneyPanel`
  5. `/eksplorasi-dataset` ([eksplorasi-dataset/page.tsx](../../frontend/src/app/eksplorasi-dataset/page.tsx)) $\to$ `MetadataPanel`, `PreviewPanel`
- **API Client, Validasi & State:** Menggunakan `fetchApi` ([client.ts](../../frontend/src/lib/api/client.ts)), skema validasi runtime ([api.ts](../../frontend/src/lib/schemas/api.ts)), `@tanstack/react-query` (`^5.108.0`) pada `frontend/src/features/*/hooks/`, serta `FilterContext` ([filter-context.tsx](../../frontend/src/contexts/filter-context.tsx)) dan [FilterBar](../../frontend/src/components/layout/filter-bar.tsx).
- **Visualisasi & Komponen UI:** Menggunakan **Recharts** (`^3.11.0`) untuk grafik, komponen **shadcn/ui** di `frontend/src/components/ui/`, serta komponen bersama (`AppShell`, `PageHeader`, `PValueDisplay`, `LoadingState`, `EmptyState`, `ErrorState`, `IsCanceledIgnoredNotice` di [states.tsx](../../frontend/src/components/shared/states.tsx)).

---

## I. Pengujian dan Kualitas Sistem

- **Backend Unit & Integration Tests:** Terverifikasi melalui eksekusi `pytest -q` pada suite [backend/tests/](../../backend/tests/) (`test_loader.py`, `test_filters.py`, `test_descriptive.py`, `test_probability.py`, `test_hypothesis.py`, `test_sensitivity.py`, `test_api.py`) dengan hasil aktual **30 passed** (menguji kalkulasi tangan `ddof=1`, Wilson CI, Chi-Square/Fisher/Monte Carlo, Mann–Whitney exact/asymptotic & tanda $r_{rb}$, deduplikasi, error `400`/`404`/`422`/`500`, dan proteksi *stack trace*).
- **Frontend & Browser Verification:** Proyek menyediakan skrip pemeriksaan TypeScript (`npx tsc --noEmit`), ESLint (`npm run lint`), dan production build (`npm run build`), serta telah melalui verifikasi browser desktop & mobile pada fase pengembangan sebelumnya. *(Catatan: pada checkpoint dokumentasi ini, hanya `pytest -q` backend yang dijalankan ulang sebagai verifikasi read-only).*

---

## J. Batasan Arsitektur dan Metodologi

1. **In-Memory CSV tanpa Database:** Dataset dimuat ke RAM saat startup (`app.state.dataset`); tidak ada persistensi database atau mutasi data.
2. **Tanpa Autentikasi, Machine Learning, atau Integrasi Real-Time:** MVP berfokus pada analisis statistik deskriptif & inferensial historis, tanpa login pengguna, prediksi ML, maupun *streaming* data.
3. **Keterbatasan Metodologis:** Desain observasional (larangan klaim kausal), ketiadaan *unique booking ID* yang mendasari keputusan sensitivitas duplikasi, serta cakupan historis dua hotel di Portugal (2015–2017).

---

## K. Referensi dan Navigasi

- **Backend Services & Core:** [sensitivity.py](../../backend/app/services/sensitivity.py), [loader.py](../../backend/app/data/loader.py), [filters.py](../../backend/app/services/filters.py), [descriptive.py](../../backend/app/services/descriptive.py), [probability.py](../../backend/app/services/probability.py), [hypothesis.py](../../backend/app/services/hypothesis.py), [formatting.py](../../backend/app/core/formatting.py), [main.py](../../backend/app/main.py)
- **Backend Routes & Schemas:** [router.py](../../backend/app/api/v1/router.py), [overview.py](../../backend/app/api/v1/overview.py), [probability.py](../../backend/app/api/v1/probability.py), [hypothesis.py API](../../backend/app/api/v1/hypothesis.py), [distributions.py](../../backend/app/api/v1/distributions.py), [dataset.py](../../backend/app/api/v1/dataset.py), [sensitivity.py API](../../backend/app/api/v1/sensitivity.py), [responses.py](../../backend/app/schemas/responses.py)
- **Backend Tests:** [test_sensitivity.py](../../backend/tests/test_sensitivity.py), [test_api.py](../../backend/tests/test_api.py), [test_loader.py](../../backend/tests/test_loader.py), [test_filters.py](../../backend/tests/test_filters.py), [test_descriptive.py](../../backend/tests/test_descriptive.py), [test_probability.py](../../backend/tests/test_probability.py), [test_hypothesis.py](../../backend/tests/test_hypothesis.py)
- **Frontend Integrasi & Komponen:** [client.ts](../../frontend/src/lib/api/client.ts), [api.ts](../../frontend/src/lib/schemas/api.ts), [filter-context.tsx](../../frontend/src/contexts/filter-context.tsx), [filter-bar.tsx](../../frontend/src/components/layout/filter-bar.tsx), [states.tsx](../../frontend/src/components/shared/states.tsx), [overview-panel.tsx](../../frontend/src/features/overview/components/overview-panel.tsx), [probability-panel.tsx](../../frontend/src/features/probability/components/probability-panel.tsx), [chi-square-panel.tsx](../../frontend/src/features/hypothesis/components/chi-square-panel.tsx), [sensitivity-panel.tsx](../../frontend/src/features/hypothesis/components/sensitivity-panel.tsx), [distribution-panel.tsx](../../frontend/src/features/lead-time/components/distribution-panel.tsx), [mann-whitney-panel.tsx](../../frontend/src/features/lead-time/components/mann-whitney-panel.tsx), [metadata-panel.tsx](../../frontend/src/features/dataset/components/metadata-panel.tsx), [preview-panel.tsx](../../frontend/src/features/dataset/components/preview-panel.tsx)
- **Kontrak API & Seri Referensi Statistik:**
  - [10-API-contract.md](../10-API-contract.md)
  - [01 — Landasan Metodologi dan Data](./01-landasan-metodologi-dan-data.md)
  - [02 — Statistik Deskriptif dan Probabilitas](./02-statistik-deskriptif-dan-probabilitas.md)
  - [03 — Uji Chi-Square, Fisher's Exact Test, Monte Carlo Chi-Square, dan Cramér's V](./03-uji-chi-square-fisher-monte-carlo-cramers-v.md)
  - [04 — Uji Mann–Whitney U dan Rank-Biserial Correlation](./04-mann-whitney-dan-rank-biserial.md)
