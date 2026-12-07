# 10 — Kontrak API (v1.2)

Base path: `/api/v1`

Skema respons yang tepat harus diimplementasikan menggunakan Pydantic di backend dan diselaraskan dengan tipe TypeScript serta skema **Zod** di frontend. Contoh di bawah ini menjelaskan field, bukan hasil yang di-hardcode.

## 1. Filter Query Bersama
Parameter query yang tersedia:
- `hotel`: `City Hotel` | `Resort Hotel` (kosongkan untuk semua)
- `is_canceled`: `0` | `1` (kosongkan untuk `all`; **jangan pernah** diterapkan pada endpoint perbandingan *outcome*)
- `customer_type`: nilai kategori string (kosongkan untuk semua)
- `deposit_type`: nilai kategori string (kosongkan untuk semua)
- `market_segment`: nilai kategori string (kosongkan untuk semua)
- `lead_time_min`: integer `>= 0` (opsional)
- `lead_time_max`: integer `>= 0` dan `>= lead_time_min` (opsional)

Hanya ekspos filter yang didukung oleh analisis tertentu. Tolak nilai tidak valid atau kombinasi filter yang tidak didukung dengan HTTP `400`. Dokumentasikan cara penanganan *missing values*.

### 1.1 Matriks Filter per-Endpoint

| Endpoint | `hotel` | `is_canceled` | `customer_type` | `deposit_type` | `market_segment` | `lead_time_min/max` | Catatan Populasi |
|---|---|---|---|---|---|---|---|
| `GET /overview` | Yes | Yes | Yes | Yes | Yes | Yes | Mendukung seluruh filter eksplorasi |
| `GET /probability` | Yes | **No** | Yes | Yes | Yes | Yes | Membutuhkan `is_canceled` `0` & `1`; tolak `is_canceled` (HTTP 400) |
| `GET /confidence-interval` | Yes | **No** | Yes | Yes | Yes | Yes | Membutuhkan `is_canceled` `0` & `1`; tolak `is_canceled` (HTTP 400) |
| `GET /hypothesis/chi-square` | Yes | **No** | Yes | Yes | Yes | Yes | Membutuhkan kedua kelas outcome; tolak `is_canceled` (HTTP 400) |
| `GET /hypothesis/mann-whitney` | Yes | **No** | Yes | Yes | Yes | Yes | Membandingkan `is_canceled=1` vs `0`; tolak `is_canceled` (HTTP 400) |
| `GET /distributions` | Yes | Yes | Yes | Yes | Yes | Yes | Mendukung seluruh filter untuk distribusi deskriptif |
| `GET /dataset` | Yes | Yes | Yes | Yes | Yes | Yes | Mendukung seluruh filter untuk pratinjau terpaginasi |
| `GET /dataset/metadata` | **No** | **No** | **No** | **No** | **No** | **No** | Mengembalikan profil dataset penuh yang tervalidasi |
| `GET /sensitivity/duplicates` | **No** | **No** | **No** | **No** | **No** | **No** | Membandingkan dataset penuh vs salinan tanpa duplikat persis sementara |
| `GET /insights` | **No** | **No** | **No** | **No** | **No** | **No** | Selalu dihitung dari dataset penuh tervalidasi |
| `POST /risk-calculator` | Body | **No** | **No** | Body | Body | Body (`lead_time` ±30) | Menerima profil booking melalui JSON body |
| `GET /export/{report}` | Yes | Sesuai laporan | Yes | Yes | Yes | Yes | Mengabaikan `is_canceled` pada laporan komparatif & mencatatnya di metodologi |

*Catatan UI*: Jika pengguna memilih filter `is_canceled` pada filter bersama, frontend **tidak boleh** mengirim parameter `is_canceled` ke endpoint yang bertanda **No** dan wajib menampilkan keterangan populasi aktif dalam Bahasa Indonesia.

## 2. Endpoints

Selain `GET /health` pada root service (*health check* di luar prefix `/api/v1`), berikut seluruh 12 endpoint analitik & laporan di bawah `/api/v1`:

| Method | Endpoint | Tujuan |
|---|---|---|
| GET | `/overview` | KPI dan rincian pemesanan |
| GET | `/probability` | Probabilitas empiris keseluruhan dan per kelompok |
| GET | `/confidence-interval` | Wilson interval untuk proporsi terpilih |
| GET | `/hypothesis/chi-square` | Uji independensi Chi-Square |
| GET | `/hypothesis/mann-whitney` | Perbandingan *lead time* |
| GET | `/distributions` | Ringkasan distribusi untuk grafik |
| GET | `/dataset` | Pratinjau data terfilter dan terpaginasi |
| GET | `/dataset/metadata` | Skema, *missingness*, duplikasi, dan validasi |
| GET | `/sensitivity/duplicates` | Perbandingan sensitivitas duplikasi (penuh vs terdeduplikasi sementara) |
| GET | `/insights` | Ringkasan temuan utama (*plain-language insights*) dari dataset lengkap |
| POST | `/risk-calculator` | Estimasi peluang pembatalan empiris & Wilson CI 95% untuk profil booking |
| GET | `/export/{report}` | Unduh laporan analisis dalam format Excel (`xlsx`) atau PDF (`pdf`) |

### 2.1 Parameter Query Spesifik Endpoint dan Default

- `GET /overview`:
  - Menerima seluruh filter bersama (`hotel`, `is_canceled`, `customer_type`, `deposit_type`, `market_segment`, `lead_time_min`, `lead_time_max`). Default: seluruhnya dikosongkan (dataset penuh tervalidasi).
- `GET /probability`:
  - `group_by`: enum opsional `hotel` | `customer_type` | `deposit_type` | `market_segment` (default: dikosongkan, mengembalikan keseluruhan + rincian default menurut `hotel`).
  - `confidence_level`: float dalam `(0, 1)`, default `0.95`.
  - Menerima filter bersama kecuali `is_canceled`.
- `GET /confidence-interval`:
  - Endpoint khusus Wilson CI satu proporsi untuk subset atau kategori target.
  - `group_by`: enum opsional `hotel` | `customer_type` | `deposit_type` | `market_segment`.
  - `group_value`: string opsional (wajib ketika `group_by` diisi).
  - `confidence_level`: float dalam `(0, 1)`, default `0.95`.
  - Menerima filter bersama kecuali `is_canceled`.
- `GET /hypothesis/chi-square`:
  - `variable`: enum wajib `hotel` | `customer_type` | `deposit_type` | `market_segment` (catatan: `deposit_type` dan `market_segment` harus ditandai `is_exploratory: true` pada respons).
  - `alpha`: float dalam `(0, 1)`, default `0.05`.
  - Menerima filter bersama kecuali `is_canceled`.
- `GET /hypothesis/mann-whitney`:
  - `target_metric`: enum `lead_time` (default `lead_time`).
  - `alternative`: enum `two-sided` | `less` | `greater` (default `two-sided`).
  - `alpha`: float dalam `(0, 1)`, default `0.05`.
  - Menerima filter bersama kecuali `is_canceled`.
- `GET /distributions`:
  - `variable`: enum wajib `lead_time` | `hotel` | `customer_type` | `deposit_type` | `market_segment` | `adr` | `total_of_special_requests`.
  - `bins`: integer opsional (`5`–`100`, default `20`) untuk histogram numerik.
  - Menerima seluruh filter bersama.
- `GET /dataset`:
  - `page`: integer `>= 1`, default `1`.
  - `page_size`: integer `1`–`100`, default `25`.
  - Menerima seluruh filter bersama.
- `GET /dataset/metadata`:
  - Tanpa parameter query filter; mengembalikan skema dataset penuh, *missingness*, jumlah duplikasi, dan metadata manifest.
- `GET /sensitivity/duplicates`:
  - Tanpa parameter query filter (`filters_applied` bernilai `{}`).
  - Membandingkan keluaran statistik inti antara dataset penuh tervalidasi dan tampilan sementara terdeduplikasi di memori (duplikat persis dihapus melalui `drop_duplicates(keep="first")`), **tanpa** mengubah atau menghapus baris dari CSV sumber.
  - Error: mengembalikan JSON HTTP `500` (`error`, `detail`, `status_code`) tanpa membocorkan *stack trace* jika dataset belum termuat atau terjadi error internal tak terduga.

## 3. Prinsip Desain Respons
Sertakan:
- `filters_applied`
- `sample_size` atau ukuran sampel kelompok yang dinamai secara jelas
- `generated_at`
- objek `data` dengan hasil komputasi

Untuk hasil proporsi sertakan:
- `successes`
- `trials`
- `proportion`
- `confidence_level`
- `ci_lower`
- `ci_upper`

Untuk chi-square sertakan:
- `variable_a`
- `variable_b`
- `method` (misalnya `"pearson_chi2"` atau metode alternatif exact/Monte Carlo jika digunakan untuk sel jarang)
- `is_exploratory` (boolean; `false` untuk `hotel` dan `customer_type`, `true` untuk variabel eksploratori)
- `observed`
- `expected`
- `chi2_statistic`
- `degrees_of_freedom`
- `p_value`
- `alpha`
- `decision`
- `cramers_v`
- `assumption_warnings`
- `sample_size`

Untuk Mann–Whitney sertakan:
- label kelompok dan `n` kelompok
- median, kuartil, dan IQR kelompok
- `u_statistic`
- `p_value`
- `alternative`
- `method`
- `effect_size`
- `effect_size_definition` (harus menyatakan konvensi tanda *rank-biserial*: positif = `is_canceled=1` cenderung memiliki peringkat `lead_time` lebih tinggi)
- `sample_size`

Untuk `GET /sensitivity/duplicates` (`SensitivityResponse`) sertakan:
- `deduplication_info`: `original_rows`, `deduplicated_rows`, `removed_exact_duplicates`
- `methodological_note`: catatan eksplisit bahwa deduplikasi bersifat sementara hanya untuk perbandingan sensitivitas dan duplikat persis dapat memengaruhi independensi observasi
- `full_dataset` dan `deduplicated_temporary` (`SensitivitySuiteResult`), masing-masing berisi:
  - `sample_size`
  - `overall_cancellation` (`ProportionCI`)
  - `by_hotel` (daftar `GroupProportionCI`)
  - `chi_square_hotel` & `chi_square_customer_type`: `method`, `chi2_statistic`, `p_value`, `p_value_display`, `log10_p_value`, `p_value_underflow`, `cramers_v`, `decision`
  - `mann_whitney_lead_time`: `method`, `u_statistic`, `p_value`, `p_value_display`, `log10_p_value`, `p_value_underflow`, `effect_size`, `canceled_median`, `canceled_iqr`, `not_canceled_median`, `not_canceled_iqr`, `decision`
- `differences` (`SensitivityDifferences`): `sample_size_diff`, `overall_proportion_diff`, `chi_square_hotel_cramers_v_diff`, `chi_square_customer_type_cramers_v_diff`, `mann_whitney_effect_size_diff`

## 4. Contoh Respons Konseptual
```json
{
  "sample_size": 100,
  "data": {
    "successes": 35,
    "trials": 100,
    "proportion": 0.35,
    "confidence_level": 0.95,
    "ci_lower": 0.0,
    "ci_upper": 0.0
  },
  "filters_applied": {},
  "generated_at": "ISO-8601 timestamp"
}
```
Nilai numerik di atas hanya bersifat ilustratif dan tidak boleh dikembalikan sebagai hasil proyek yang sebenarnya. Implementasi harus menghitung nilai nyata dari dataset.

Struktur konseptual respons `GET /api/v1/sensitivity/duplicates` (nilai ilustratif):
```json
{
  "sample_size": 100,
  "excluded_missing_count": 0,
  "filters_applied": {},
  "generated_at": "ISO-8601 timestamp",
  "data": {
    "deduplication_info": {
      "original_rows": 100,
      "deduplicated_rows": 80,
      "removed_exact_duplicates": 20
    },
    "methodological_note": "Sensitivity comparison only; exact duplicates are retained in the primary dataset...",
    "full_dataset": {
      "sample_size": 100,
      "overall_cancellation": {
        "successes": 35,
        "trials": 100,
        "proportion": 0.35,
        "confidence_level": 0.95,
        "ci_lower": 0.26,
        "ci_upper": 0.45,
        "available": true,
        "warning": null
      },
      "by_hotel": [],
      "chi_square_hotel": {
        "method": "pearson_chi2",
        "chi2_statistic": 0.0,
        "p_value": 0.05,
        "p_value_display": "p = 0,0500",
        "log10_p_value": -1.301,
        "p_value_underflow": false,
        "cramers_v": 0.0,
        "decision": "fail to reject H0"
      },
      "chi_square_customer_type": {},
      "mann_whitney_lead_time": {
        "method": "asymptotic",
        "u_statistic": 0.0,
        "p_value": 0.05,
        "p_value_display": "p = 0,0500",
        "log10_p_value": -1.301,
        "p_value_underflow": false,
        "effect_size": 0.0,
        "canceled_median": 0.0,
        "canceled_iqr": 0.0,
        "not_canceled_median": 0.0,
        "not_canceled_iqr": 0.0,
        "decision": "fail to reject H0"
      }
    },
    "deduplicated_temporary": {
      "sample_size": 80,
      "overall_cancellation": {},
      "by_hotel": [],
      "chi_square_hotel": {},
      "chi_square_customer_type": {},
      "mann_whitney_lead_time": {}
    },
    "differences": {
      "sample_size_diff": 20,
      "overall_proportion_diff": 0.0,
      "chi_square_hotel_cramers_v_diff": 0.0,
      "chi_square_customer_type_cramers_v_diff": 0.0,
      "mann_whitney_effect_size_diff": 0.0
    }
  }
}
```

## 5. Paginasi
`GET /dataset?page=1&page_size=25` dengan batas maksimum ukuran halaman. Kembalikan `items`, `page`, `page_size`, `total_records`, dan `total_pages`.

## 6. Dokumentasi API
Gunakan OpenAPI/Swagger UI yang dihasilkan FastAPI. Dokumentasikan makna parameter, nilai yang diizinkan, perilaku data yang hilang (*missing-data*), dan catatan kehati-hatian statistik (*statistical caveats*).

## 7. Ekspor Laporan (Excel/PDF)
`GET /api/v1/export/{report}?format=xlsx|pdf` mengembalikan file unduhan (`Content-Disposition: attachment`), bukan JSON. Nilai `report`: `ringkasan`, `insight`, `probabilitas`, `uji-hipotesis`, `analisis-lead-time`, `kalkulator-risiko`, `eksplorasi-dataset`.

- Laporan dibangun dengan memanggil fungsi endpoint yang sama dengan dashboard, jadi angkanya identik dengan tampilan layar. Modul `app/reports/` hanya menyusun, memberi label, dan memformat hasil.
- Filter bersama diterima seperti endpoint lain. Laporan yang membandingkan dua kelas outcome (`probabilitas`, `uji-hipotesis`, uji Mann-Whitney pada `analisis-lead-time`) mengabaikan `is_canceled` dan mencatatnya di bagian catatan metodologi.
- Parameter tambahan: `confidence_level` (0,8–0,999; default 0,95) untuk `probabilitas`; `lead_time` (0–1500, wajib) untuk `kalkulator-risiko`, yang memakai `hotel`, `deposit_type`, dan `market_segment` sebagai profil reservasi.
- Struktur laporan: judul, tujuan, waktu pembuatan, `n`, filter, temuan utama, bagian bernomor (fakta, grafik batang, tabel), lalu catatan metodologi. Excel: sheet `Ringkasan` ditambah satu sheet per tabel; `eksplorasi-dataset` menambah sheet `Data` berisi semua baris terfilter tanpa kolom leakage.
- Error: `400` untuk parameter tidak valid, `422` jika tidak ada baris yang cocok dengan filter atau statistik tidak dapat dihitung.
- Durasi: laporan yang memuat uji chi-square `market_segment` (fallback Monte Carlo) butuh sekitar 50–65 detik; ekspor Excel seluruh 119.390 baris butuh sekitar 1,5 menit (openpyxl dengan `lxml`; waktu tergantung mesin).
