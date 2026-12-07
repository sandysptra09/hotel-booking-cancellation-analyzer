# Testing Checklist Terpusat — Hotel Booking Cancellation Analyzer

Dokumen ini adalah lembar kerja (*checklist*) pengujian end-to-end terpusat untuk seluruh fitur aplikasi **Hotel Booking Cancellation Analyzer** (v1.2). Seluruh skenario disusun agar dapat dijalankan oleh anggota kelompok secara praktis melalui browser dan Developer Tools tanpa perlu membaca kode sumber.

---

## A. Informasi Pengujian

- **Nama Aplikasi:** Hotel Booking Cancellation Analyzer (v1.2)
- **Tujuan Checklist:** Memverifikasi kesiapan environment, fungsionalitas 8 halaman antarmuka (6 menu sidebar + 2 route teknis via URL langsung), ekspor Excel/PDF, konsistensi angka statistik terhadap baseline proyek, penanganan error/edge cases, responsivitas layar, dan integrasi 13 endpoint API.
- **Ruang Lingkup:** Pengujian manual UI (`http://localhost:3000`), verifikasi API (`http://127.0.0.1:8000`), serta pencatatan temuan sebelum presentasi.
- **Panduan Referensi:** Gunakan [00 — Panduan Umum Pengujian Aplikasi](./panduan-pengujian/00-panduan-pengujian.md) beserta panduan individual `01`–`07` sebagai petunjuk langkah detail.

| Kolom Isian Penguji | Keterangan |
| :--- | :--- |
| **Nama Penguji** | `____________________` |
| **Tanggal Pengujian** | `____-__-__` |
| **Browser & Versi** | `____________________` *(mis. Chrome / Firefox / Edge versi ...)* |
| **Perangkat & OS** | `____________________` *(mis. Laptop Linux / Windows / macOS)* |
| **Environment URL** | Frontend: `http://localhost:3000` \| Backend: `http://127.0.0.1:8000` |

---

## B. Petunjuk Penggunaan

Gunakan lima status baku berikut saat mengisi kolom **Status**:

| Status | Arti & Aturan Penggunaan |
| :--- | :--- |
| **`Belum Diuji`** | Status awal sebelum skenario dijalankan oleh penguji. |
| **`PASS`** | Skenario dijalankan dan *Actual Result* sesuai dengan *Expected Result*. |
| **`FAIL`** | Skenario dijalankan tetapi gagal, angka menyimpang di luar toleransi pembulatan, atau muncul error tak terduga. |
| **`BLOCKED`** | Skenario tidak dapat dijalankan karena prasyarat atau dependensi belum siap (mis. backend mati). |
| **`NOT APPLICABLE`** | Skenario tidak berlaku pada perangkat/konfigurasi pengujian saat itu (mis. uji drawer mobile pada layar desktop). |

**Aturan Pencatatan:**
- **Jangan mengubah status menjadi `PASS` sebelum skenario benar-benar dijalankan sendiri.**
- Catat nilai aktual atau tangkapan layar/pesan error singkat pada kolom **Actual Result / Bukti**.
- Nilai statistik di UI dibulatkan oleh formatter frontend (mis. 2 desimal untuk persentase/mean, 4 desimal untuk *Cramér's V*/*rank-biserial*); selisih pembulatan kecil adalah wajar.

---

## C. Pre-Test Checklist

| ID | Skenario Pengujian | Expected Result | Status | Actual Result / Bukti | Catatan |
| :-: | :--- | :--- | :---: | :--- | :--- |
| `PRE-01` | Verifikasi prasyarat runtime (`python3 --version`, `node -v`, `npm -v`) | Python `>= 3.14`, Node.js `>= 20`, dan `npm` tersedia. | `Belum Diuji` | — | — |
| `PRE-02` | Verifikasi keberadaan dataset & manifest | `backend/data/raw/hotel_bookings.csv` (`119.390` baris) & `backend/data/reports/data_manifest.json` ada (*read-only*). | `Belum Diuji` | — | — |
| `PRE-03` | Verifikasi environment variables | `backend/.env` dan `frontend/.env.local` sesuai `.env.example` masing-masing. | `Belum Diuji` | — | — |
| `PRE-04` | Jalankan backend & cek `/health` | `uvicorn app.main:app --reload` berjalan; `http://127.0.0.1:8000/health` mengembalikan `{"status":"ok"}`. | `Belum Diuji` | — | — |
| `PRE-05` | Jalankan frontend & buka aplikasi | `npm run dev` berjalan; `http://localhost:3000` terbuka tanpa halaman putih atau error fatal. | `Belum Diuji` | — | — |
| `PRE-06` | Siapkan Browser Developer Tools | Tab *Console* dan *Network* terbuka untuk memantau request API dan error. | `Belum Diuji` | — | — |

---

## D. Functional Testing

Mencakup seluruh fitur pada panduan [00](./panduan-pengujian/00-panduan-pengujian.md), [01](./panduan-pengujian/01-dashboard-overview.md), [02](./panduan-pengujian/02-analisis-probabilitas.md), [03](./panduan-pengujian/03-confidence-interval.md), [04](./panduan-pengujian/04-uji-hipotesis.md), [05](./panduan-pengujian/05-analisis-lead-time.md), [06](./panduan-pengujian/06-eksplorasi-dataset.md), dan [07](./panduan-pengujian/07-analisis-sensitivitas.md).

| ID | Fitur / Modul | Skenario Pengujian | Expected Result | Status | Actual Result / Bukti | Catatan |
| :-: | :--- | :--- | :--- | :---: | :--- | :--- |
| `FUN-01` | **Dashboard (`/`)** | Muat halaman `/` tanpa filter | 4 `KpiCard`, grafik hotel, tabel breakdown, rentang tanggal `2015-07-01 s.d. 2017-08-31`, dan ringkasan anomali (`31.994` / `1` / `180`) tampil. | `Belum Diuji` | — | — |
| `FUN-02` | **Dashboard (`/`)** | Hover batang grafik hotel & uji filter `hotel = City Hotel` | Tooltip tampil; `Total Reservasi` berubah menjadi `79.330` (`41,73%`). | `Belum Diuji` | — | — |
| `FUN-03` | **Probabilitas (`/probabilitas`)** | Uji dropdown `group_by`: `hotel`, `customer_type`, `deposit_type`, `market_segment` | Grafik & tabel memperbarui kategori; badge `Perbandingan Eksploratori` muncul pada `deposit_type` dan `market_segment`. | `Belum Diuji` | — | — |
| `FUN-04` | **Confidence Interval (`/probabilitas`)** | Uji dropdown `confidence_level`: `90%`, `95%`, `99%` | Batas bawah–atas Wilson CI di `KpiCard` ke-2 dan tabel berubah (`90%` < `95%` < `99%`), sedangkan estimasi titik tetap `37,04%`. | `Belum Diuji` | — | — |
| `FUN-05` | **Uji Hipotesis (`/uji-hipotesis`)** | Tab 1 Chi-Square: uji 4 variabel (`hotel`, `customer_type`, `deposit_type`, `market_segment`) | $H_0/H_1$, $\chi^2$, $df$, `p < 0,001`, *Cramér's V*, dan tabel kontingensi *Observed vs Expected* tampil; `market_segment` memakai `monte_carlo_chi2` + warning *sparse*. | `Belum Diuji` | — | — |
| `FUN-06` | **Sensitivitas (`/uji-hipotesis`)** | Buka Tab 2 `Analisis Sensitivitas Duplikasi` & ubah `FilterBar` | Perbandingan `119.390` vs `87.396` (`31.994` duplikat) tampil; mengubah `FilterBar` **tidak** mengubah angka `SensitivityPanel`. | `Belum Diuji` | — | — |
| `FUN-07` | **Lead Time (`/analisis-lead-time`)** | Ubah dropdown `Jumlah Bin` (`10`, `20`, `30`, `50`) & hover histogram | Histogram & tooltip berubah sesuai jumlah bin; 4 `KpiCard` deskriptif tampil. | `Belum Diuji` | — | — |
| `FUN-08` | **Mann–Whitney (`/analisis-lead-time`)** | Ubah dropdown `Arah Uji` (`two-sided`, `greater`, `less`) | `two-sided` & `greater` menghasilkan `p < 0,001` (`Tolak H0`), `less` menghasilkan `p = 1,0000` (`Gagal Tolak H0`); `MethodologyNote` menegaskan uji peringkat bukan uji median otomatis. | `Belum Diuji` | — | — |
| `FUN-09` | **Eksplorasi (`/eksplorasi-dataset`)** | Tab 1 Pratinjau: klik `Berikutnya` lalu `Sebelumnya`, dan terapkan filter `hotel = City Hotel` | Halaman 1 $\to$ 2 (`25` baris/halaman); filter mengubah total menjadi `79.330` (`3.174` halaman). | `Belum Diuji` | — | — |
| `FUN-10` | **Metadata (`/eksplorasi-dataset`)** | Tab 2 Metadata: periksa 32 kolom, *missingness*, & badge *leakage*; lalu ubah `FilterBar` | 32 kolom tampil; `reservation_status` & `reservation_status_date` berbadge `Leakage (Dikecualikan)`; Tab Metadata **tetap** menampilkan `119.390` baris meski `FilterBar` aktif. | `Belum Diuji` | — | — |
| `FUN-11` | **Global `FilterBar`** | Terapkan `lead_time_min = 30`, `lead_time_max = 90` via `Enter`/`blur`, pindah halaman, lalu klik `Atur Ulang Filter` | Filter aktif persisten lintas halaman; `Atur Ulang Filter` mengembalikan seluruh state ke awal. *(Catatan: tidak ada filter tanggal di `FilterBar`)*. | `Belum Diuji` | — | — |
| `FUN-12` | **Perilaku `is_canceled`** | Aktifkan `is_canceled = 1` di `FilterBar`, lalu cek `/`, `/probabilitas`, `/uji-hipotesis`, `/analisis-lead-time`, `/eksplorasi-dataset` | Diterapkan pada `/` (`44.224`) & `/eksplorasi-dataset`; diabaikan + muncul `IsCanceledIgnoredNotice` pada `/probabilitas`, `/uji-hipotesis`, dan Mann–Whitney; **tetap memfilter histogram** di `/analisis-lead-time`. | `Belum Diuji` | — | — |
| `FUN-13` | **Loading State** | Amati transisi saat berpindah tab/filter berat | `LoadingState` tampil sesaat lalu selesai tanpa macet (*stuck*). *(Catatan: skenario backend mati / network `ErrorState` belum diverifikasi live)*. | `Belum Diuji` | — | — |

---

## E. Statistical Output Validation

Verifikasi angka UI terhadap baseline resmi proyek pada kondisi **tanpa filter** (perhatikan pembulatan tampilan UI; seluruh asosiasi bersifat observasional, bukan kausal, dan UI `SensitivityPanel` tidak membandingkan *p-value*):

| ID | Indikator Statistik | Lokasi Halaman / Tab | Nilai Referensi | Status | Actual Result / Bukti | Catatan |
| :-: | :--- | :--- | :---: | :---: | :--- | :--- |
| `STA-01` | Total reservasi | `/` (`OverviewPanel`) | `119.390` | `Belum Diuji` | — | — |
| `STA-02` | Reservasi `canceled` (`is_canceled=1`) | `/` (`OverviewPanel`) | `44.224` | `Belum Diuji` | — | — |
| `STA-03` | Reservasi `not_canceled` (`is_canceled=0`) | `/` (`OverviewPanel`) | `75.166` | `Belum Diuji` | — | — |
| `STA-04` | *Cancellation rate* keseluruhan | `/` & `/probabilitas` | `37,04%` | `Belum Diuji` | — | — |
| `STA-05` | `City Hotel` *cancellation rate* | `/` & `/probabilitas` | `41,73%` | `Belum Diuji` | — | — |
| `STA-06` | `Resort Hotel` *cancellation rate* | `/` & `/probabilitas` | `27,76%` | `Belum Diuji` | — | — |
| `STA-07` | Overall Wilson 95% CI | `/probabilitas` | `36,77% – 37,32%` | `Belum Diuji` | — | — |
| `STA-08` | `hotel` Chi-Square ($\chi^2$) | `/uji-hipotesis` (Tab 1) | `2.225,52` | `Belum Diuji` | — | `df = 1`, `pearson_chi2` |
| `STA-09` | `hotel` Cramér's V | `/uji-hipotesis` (Tab 1) | `0,1365` | `Belum Diuji` | — | — |
| `STA-10` | `customer_type` Cramér's V | `/uji-hipotesis` (Tab 1) | `0,1364` | `Belum Diuji` | — | `df = 3`, `pearson_chi2` |
| `STA-11` | `deposit_type` Cramér's V | `/uji-hipotesis` (Tab 1) | `0,4815` | `Belum Diuji` | — | Eksploratori (`df = 2`) |
| `STA-12` | `market_segment` Cramér's V | `/uji-hipotesis` (Tab 1) | `0,2668` | `Belum Diuji` | — | Eksploratori, `monte_carlo_chi2` |
| `STA-13` | `lead_time` Mean | `/analisis-lead-time` | `104,01 hari` | `Belum Diuji` | — | — |
| `STA-14` | `lead_time` Median | `/analisis-lead-time` | `69 hari` (`69,0`) | `Belum Diuji` | — | — |
| `STA-15` | `lead_time` Sample SD (`ddof=1`) | `/analisis-lead-time` | `106,86 hari` | `Belum Diuji` | — | — |
| `STA-16` | Mann–Whitney $U$ (`lead_time`) | `/analisis-lead-time` | `2.291.186.266,5` | `Belum Diuji` | — | `asymptotic`, `Ties: Ya` |
| `STA-17` | Mann–Whitney *rank-biserial* ($r_{rb}$) | `/analisis-lead-time` | `0,3785` | `Belum Diuji` | — | Positif = `is_canceled=1` lebih tinggi |
| `STA-18` | *Duplicate sensitivity*: baris asli | `/uji-hipotesis` (Tab 2) | `119.390` | `Belum Diuji` | — | — |
| `STA-19` | *Duplicate sensitivity*: baris terdeduplikasi | `/uji-hipotesis` (Tab 2) | `87.396` | `Belum Diuji` | — | — |
| `STA-20` | *Duplicate sensitivity*: duplikat tambahan | `/uji-hipotesis` (Tab 2) | `31.994` | `Belum Diuji` | — | — |

---

## F. Error Handling dan *Edge Cases*

| ID | Skenario *Edge Case* / Error | Expected Result | Status | Actual Result / Bukti | Catatan |
| :-: | :--- | :--- | :---: | :--- | :--- |
| `ERR-01` | Chi-Square degenerat (`variable=hotel` + `FilterBar hotel=City Hotel`) | Backend mengembalikan `HTTP 422`; UI menampilkan `ErrorState` (`"Sampel Tidak Mencukupi untuk Pengujian Statistik"`) + tombol `Coba Lagi`. | `Belum Diuji` | — | Perilaku validasi statistik yang disengaja. |
| `ERR-02` | *Empty State* (`lead_time_min = 999` + Enter) | UI menampilkan `EmptyState` (*"Tidak ada data yang cocok dengan filter aktif"*) + tombol `Atur Ulang Filter`. | `Belum Diuji` | — | — |
| `ERR-03` | Paginasi halaman terakhir di `/eksplorasi-dataset` | Pada halaman `4.776` (tanpa filter), tombol `Berikutnya` nonaktif (`disabled`). | `Belum Diuji` | — | — |
| `ERR-04` | Tampilan *missing value* pada tabel pratinjau | Nilai `null`/`undefined` tampil sebagai tanda `—`. | `Belum Diuji` | — | — |
| `ERR-05` | Console browser saat pemuatan awal | Tidak ada JS runtime error atau CORS error. *(Catatan: 1 pesan resource `404` awal pernah terlihat pada uji live sebelumnya dan penyebabnya belum terkonfirmasi)*. | `Belum Diuji` | — | Catat bila `404` muncul lagi. |

---

## G. Responsive dan Browser Compatibility

*(Catatan: kompatibilitas lintas browser hanya berstatus lulus pada browser yang benar-benar Anda uji di Bagian A).*

| ID | Viewport / Aspek | Expected Result | Status | Actual Result / Bukti | Catatan |
| :-: | :--- | :--- | :---: | :--- | :--- |
| `RES-01` | **Desktop (`1440×900`)** | Sidebar persisten tampil di kiri; `FilterBar` 6 kolom, grafik, dan tabel tampil tanpa *horizontal overflow*. | `Belum Diuji` | — | — |
| `RES-02` | **Tablet (`768×1024`)** | Halaman dapat digunakan; periksa apakah `TabsList` di `/eksplorasi-dataset` mengalami *clipping* ringan / scrollbar horizontal. | `Belum Diuji` | — | Temuan minor teridentifikasi pada `10.5.0.1`. |
| `RES-03` | **Mobile (`390×844`)** | Sidebar tergantikan tombol `"Buka menu navigasi"` (*Sheet drawer* buka/tutup lancar), `FilterBar` tersusun ringkas 2 kolom, Hero `/tentang` terpusat rapi, tab & tabel terbaca. | `Belum Diuji` | — | — |

---

## H. API dan Integration Smoke Test (13 Endpoint)

Verifikasi melalui tab *Network* browser atau akses langsung URL API (Swagger UI di `http://127.0.0.1:8000/docs`):

| ID | Method & Endpoint | Kategori Integrasi UI | Expected Result | Status | Actual Result / Bukti | Catatan |
| :-: | :--- | :--- | :--- | :---: | :--- | :--- |
| `API-01` | `GET /health` | Endpoint kesehatan backend (tidak dipanggil UI hooks). | HTTP `200`, `{"status":"ok"}`. | `Belum Diuji` | — | — |
| `API-02` | `GET /api/v1/overview` | Dipanggil langsung oleh `/`. | HTTP `200`, `sample_size: 119390`. | `Belum Diuji` | — | — |
| `API-03` | `GET /api/v1/probability` | Dipanggil langsung oleh `/probabilitas` (memuat Wilson CI). | HTTP `200`, mengembalikan `overall` & `groups[]` beserta CI. | `Belum Diuji` | — | — |
| `API-04` | `GET /api/v1/confidence-interval` | Tersedia di backend & `client.ts`, **tidak dipanggil langsung oleh UI**. | HTTP `200` saat diakses manual (mis. `?group_by=hotel&group_value=City%20Hotel`). | `Belum Diuji` | — | UI memakai `API-03`. |
| `API-05` | `GET /api/v1/hypothesis/chi-square` | Dipanggil langsung oleh `/uji-hipotesis` (Tab 1). | HTTP `200` untuk 4 variabel; HTTP `422` pada tabel degenerat. | `Belum Diuji` | — | — |
| `API-06` | `GET /api/v1/hypothesis/mann-whitney` | Dipanggil langsung oleh `/analisis-lead-time`. | HTTP `200`, mengembalikan `u_statistic`, `effect_size`, `groups`. | `Belum Diuji` | — | — |
| `API-07` | `GET /api/v1/distributions` | Dipanggil langsung oleh `/analisis-lead-time`. | HTTP `200`, mengembalikan `numeric_summary` & `bins[]`. | `Belum Diuji` | — | — |
| `API-08` | `GET /api/v1/dataset` | Dipanggil langsung oleh `/eksplorasi-dataset` (Tab 1). | HTTP `200`, mengembalikan `25` item per halaman & `total_pages`. | `Belum Diuji` | — | — |
| `API-09` | `GET /api/v1/dataset/metadata` | Dipanggil langsung oleh `/eksplorasi-dataset` (Tab 2). | HTTP `200`, mengembalikan `32` kolom & `anomalies`. | `Belum Diuji` | — | — |
| `API-10` | `GET /api/v1/sensitivity/duplicates` | Dipanggil langsung oleh `/uji-hipotesis` (Tab 2). | HTTP `200`, mengembalikan `full_dataset`, `deduplicated_temporary`, `differences`. | `Belum Diuji` | — | — |
| `API-11` | `GET /api/v1/insights` | Dipanggil langsung oleh `/insight` dan ringkasan `/` (Mode Sederhana). | HTTP `200`, mengembalikan daftar kartu insight dari dataset penuh. | `Belum Diuji` | — | — |
| `API-12` | `POST /api/v1/risk-calculator` | Dipanggil oleh `/kalkulator-risiko` saat tombol hitung diklik. | HTTP `200`, mengembalikan `proportion`, `wilson_ci`, `risk_badge`; HTTP `400` jika input tidak valid. | `Belum Diuji` | — | — |
| `API-13` | `GET /api/v1/export/{report}` | Dipanggil tombol *Unduh Excel / PDF* di 7 halaman analisis. | HTTP `200`, header `Content-Disposition: attachment`, file valid `.xlsx` (`PK`) atau `.pdf` (`%PDF`). | `Belum Diuji` | — | — |

---

## I. Test Summary dan Sign-Off

Total skenario pada checklist ini: **`60` skenario** (`6 PRE` + `13 FUN` + `20 STA` + `5 ERR` + `3 RES` + `13 API`).

| Kategori | Total Skenario | `PASS` | `FAIL` | `BLOCKED` | `NOT APPLICABLE` | `Belum Diuji` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **C. Pre-Test (`PRE`)** | `6` | `0` | `0` | `0` | `0` | `6` |
| **D. Functional (`FUN`)** | `13` | `0` | `0` | `0` | `0` | `13` |
| **E. Statistical (`STA`)** | `20` | `0` | `0` | `0` | `0` | `20` |
| **F. Error & Edge (`ERR`)** | `5` | `0` | `0` | `0` | `0` | `5` |
| **G. Responsive (`RES`)** | `3` | `0` | `0` | `0` | `0` | `3` |
| **H. API Smoke (`API`)** | `13` | `0` | `0` | `0` | `0` | `13` |
| **TOTAL** | **`60`** | **`0`** | **`0`** | **`0`** | **`0`** | **`60`** |

**Catatan & Bukti Tambahan Penguji:**
> `______________________________________________________________________`

| Peran | Nama | Tanggal | Tanda Tangan / Persetujuan |
| :--- | :--- | :--- | :--- |
| **Penguji Utama** | `____________________` | `____-__-__` | `____________________` |
| **Peninjau / Koordinator** | `____________________` | `____-__-__` | `____________________` |

---

**Referensi Terkait:** [00 — Panduan Umum](./panduan-pengujian/00-panduan-pengujian.md) | [01 — Landasan Metodologi & Data](./referensi-statistik/01-landasan-metodologi-dan-data.md) | [05 — Arsitektur API](./referensi-statistik/05-sensitivitas-duplikasi-dan-arsitektur-api.md)
