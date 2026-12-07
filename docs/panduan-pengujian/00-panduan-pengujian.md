# 00 — Panduan Umum Pengujian Aplikasi

Dokumen ini merupakan panduan utama untuk menjalankan dan menguji aplikasi **Hotel Booking Cancellation Analyzer** secara menyeluruh. Panduan ini disusun sebagai titik awal sebelum anggota kelompok mengikuti panduan pengujian fitur individual (`01` hingga `07`).

---

## 1. Pendahuluan

### 1.1 Tujuan dan Pengguna Panduan

Panduan ini dibuat agar seluruh anggota kelompok—termasuk anggota yang tidak mempelajari kode sumber (*source code*) Python maupun TypeScript secara mendalam—dapat:
1. Menyiapkan dan menjalankan aplikasi secara lokal di komputer masing-masing.
2. Menguji seluruh halaman, navigasi, kontrol interaktif, dan filter populasi.
3. Memverifikasi kesesuaian angka statistik yang tampil di layar dengan hasil perhitungan resmi proyek.
4. Memahami arti angka dan visualisasi untuk dijelaskan saat sesi diskusi maupun presentasi akademik.

### 1.2 Ruang Lingkup dan Hubungan dengan Panduan Individual

- **Panduan umum ini (`00`)** membahas persiapan lingkungan (*environment*), cara menyalakan server backend dan frontend, daftar periksa verifikasi awal, aturan kerja komponen navigasi dan filter global (`FilterBar`), serta tata cara pencatatan hasil pengujian.
- **Panduan individual (`01`–`07`)** memandu langkah simulasi langkah demi langkah (*step-by-step*) pada setiap modul analisis beserta tanya-jawab presentasi dan skenario *edge case*.

### 1.3 Pengujian Fungsional vs Pemahaman Hasil Statistik

Dalam proyek ini, pengujian mencakup dua dimensi yang saling melengkapi:
- **Pengujian fungsional aplikasi:** Memastikan halaman terbuka tanpa *error*, dropdown dan tab berfungsi, grafik serta tabel berubah saat filter diterapkan, dan pesan peringatan tampil dengan benar pada kondisi batas (*edge cases*).
- **Pemahaman hasil statistik:** Memastikan penguji mampu membaca proporsi pembatalan, *Confidence Interval*, nilai *p-value*, ukuran efek (*Cramér's V* dan *rank-biserial correlation*), serta batasan metodologis (seperti larangan klaim sebab-akibat pada data observasional).

---

## 2. Gambaran Umum Aplikasi

**Hotel Booking Cancellation Analyzer** adalah aplikasi web analisis statistik deskriptif dan inferensial untuk mengeksplorasi pola pembatalan reservasi hotel secara transparan dan reprodusibel. Seluruh perhitungan statistik dijalankan secara terpusat di backend **FastAPI**, sedangkan frontend **Next.js** bertugas menyajikan visualisasi dan kontrol interaksi.

- **Dataset:** *Hotel Booking Demand Dataset* (Antonio et al., 2019), terdiri atas **119.390 baris** reservasi dan **32 kolom** CSV (`backend/data/raw/hotel_bookings.csv`, periode kedatangan `2015-07-01` s.d. `2017-08-31`).
- **Unit Analisis:** Satu baris data merepresentasikan satu catatan transaksi pemesanan (*reservation row*).
- **Variabel Target (`is_canceled`):**
  - `1` = reservasi **dibatalkan** (*canceled*) — **44.224** baris (**37,04%**).
  - `0` = reservasi **tidak dibatalkan** (*not canceled*) — **75.166** baris (**62,96%**).

### Delapan Halaman Aplikasi (Route Aktual)

Aplikasi memiliki **8 halaman (route)** yang mendukung **toggle Mode Sederhana / Mode Statistik** serta tombol **Unduh Excel (`.xlsx`) & PDF (`.pdf`)** dari backend:

| No | Route | Nama Halaman di UI | Sidebar | Ringkasan Fungsi Utama |
| :-: | :--- | :--- | :---: | :--- |
| 1 | `/` | **Ringkasan Dashboard** | Ya | Mode Sederhana (*dot grid* per 100 booking & kesimpulan) dan Mode Statistik (4 kartu KPI, grafik batang hotel, rentang tanggal, dan anomali dataset). |
| 2 | `/insight` | **Insight Utama** | Ya | Kartu temuan utama dalam bahasa non-teknis dari dataset lengkap (`FilterBar` disembunyikan). |
| 3 | `/kalkulator-risiko` | **Kalkulator Risiko** | Ya | Simulasi peluang pembatalan empiris (`P(batal)`, Wilson CI 95%, tingkat risiko) untuk profil booking terpilih (`FilterBar` disembunyikan). |
| 4 | `/analisis-lead-time` | **Analisis Lead Time** | Ya | Statistik deskriptif (`ddof=1`), histogram interaktif `lead_time` + catatan interpretasi, dan uji non-parametrik **Mann–Whitney U**. |
| 5 | `/eksplorasi-dataset` | **Eksplorasi Dataset** | Ya | Pratinjau data terpaginasi (`25` baris/halaman), profil 32 kolom, *missing values*, penandaan *leakage*, dan ekspor Excel bebas kolom *leakage*. |
| 6 | `/tentang` | **Tentang & Tim** | Ya | Profil Kelompok *Antek antek Mahesa (RPL 5A)*, dosen pengampu *Dr. Muh. Asriadi AM, S.Pd., M.Pd.*, foto & role tim, serta hak cipta (`FilterBar` disembunyikan). |
| 7 | `/probabilitas` | **Analisis Probabilitas** | Tidak *(URL langsung)* | Probabilitas pembatalan empiris keseluruhan & per kategori beserta **Wilson *Confidence Interval*** (`90%`, `95%`, `99%`). |
| 8 | `/uji-hipotesis` | **Uji Hipotesis** | Tidak *(URL langsung)* | Tab **Uji Independensi Chi-Square** (*Pearson*, *Fisher*, *Monte Carlo*, *Cramér's V*) dan tab **Analisis Sensitivitas Duplikasi** (`119.390` vs `87.396` baris). |

---

## 3. Persiapan Pengujian

Sebelum menjalankan aplikasi, pastikan prasyarat berikut telah terpenuhi sesuai dokumentasi konfigurasi proyek:

| Komponen | Prasyarat Aktual | Keterangan & Lokasi Direktori |
| :--- | :--- | :--- |
| **Python** | `>= 3.14` (terverifikasi pada `3.14.5`) | Digunakan pada direktori `backend/` dengan `venv` dan `pip`. |
| **Node.js & npm** | Node.js `>= 20` dan `npm` | Digunakan pada direktori `frontend/`. |
| **Dataset Mentah** | `backend/data/raw/hotel_bookings.csv` | Berkas CSV *read-only* (`119.390` baris, `32` kolom). |
| **Manifest Data** | `backend/data/reports/data_manifest.json` | Metadata integritas dataset Phase 01. |
| **Environment Backend** | `backend/.env` (disalin dari `backend/.env.example`) | Variabel: `DATASET_PATH=data/raw/hotel_bookings.csv`, `MANIFEST_PATH=data/reports/data_manifest.json`, `CORS_ORIGINS=http://localhost:3000`. |
| **Environment Frontend** | `frontend/.env.local` (disalin dari `frontend/.env.example`) | Variabel: `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000`. |

> **Catatan Instalasi Awal & Penyiapan Dataset:**  
> - Instalasi dependency (`pip install -r requirements.txt` di backend dan `npm ci` di frontend) serta penyalinan file `.env.example` **hanya perlu dilakukan satu kali** saat pertama kali menyiapkan environment (atau ketika ada pembaruan dependency).
> - Dataset `backend/data/raw/hotel_bookings.csv` **sudah disertakan dalam *GitHub Private Repository*** dan langsung tersedia setelah *clone* (sumber referensi: https://www.kaggle.com/datasets/jessemostipak/hotel-booking-demand); jangan memodifikasi dataset asli. Jika file tidak tersedia, backend akan gagal startup dengan `DatasetValidationError`.
> - Instruksi instalasi lengkap tersedia pada [README Utama Proyek](../../README.md), [README Backend](../../backend/README.md), dan [README Frontend](../../frontend/README.md).

---

## 4. Menjalankan Aplikasi

Aplikasi membutuhkan **dua terminal** yang berjalan secara bersamaan (satu untuk backend FastAPI dan satu untuk frontend Next.js):

### Langkah 1–4: Menjalankan Server Backend (Terminal 1)

1. Buka terminal pertama pada direktori root proyek.
2. Masuk ke direktori `backend`:
   ```bash
   cd backend
   ```
3. Aktifkan virtual environment Python:
   - **Linux / Fedora:**
     ```bash
     source .venv/bin/activate
     ```
     *(Jika `.env` belum pernah dibuat, jalankan `cp .env.example .env` satu kali).*
   - **Windows (PowerShell):**
     ```powershell
     .\.venv\Scripts\Activate.ps1
     ```
     *(Jika `.env` belum pernah dibuat, jalankan `Copy-Item .env.example .env` satu kali).*
4. Jalankan server FastAPI menggunakan Uvicorn:
   ```bash
   uvicorn app.main:app --reload
   ```
   **Hasil yang diharapkan:** Terminal menampilkan pesan `Application startup complete.` dan `Uvicorn running on http://127.0.0.1:8000`.

### Langkah 5–8: Menjalankan Server Frontend & Membuka Browser (Terminal 2)

5. Buka terminal kedua pada direktori root proyek (jangan menutup Terminal 1).
6. Masuk ke direktori `frontend`:
   ```bash
   cd frontend
   ```
   *(Jika `.env.local` belum pernah dibuat, jalankan `cp .env.example .env.local` di Linux/Fedora atau `Copy-Item .env.example .env.local` di Windows PowerShell satu kali).*
7. Jalankan development server Next.js:
   ```bash
   npm run dev
   ```
   **Hasil yang diharapkan:** Terminal menampilkan `Ready` dan alamat `Local: http://localhost:3000`.
8. Buka browser dan akses alamat berikut:
   - **Frontend Aplikasi:** `http://localhost:3000`
   - **Backend API Base:** `http://127.0.0.1:8000` (atau `http://localhost:8000`)
   - **Health Check Backend:** `http://127.0.0.1:8000/health` (harus menampilkan `{"status":"ok"}`)

---

## 5. Verifikasi Awal (Checklist Pra-Pengujian)

Sebelum memulai skenario pengujian detail, beri tanda centang pada daftar pemeriksaan awal berikut:

- [ ] **Backend berjalan:** Terminal 1 aktif tanpa *crash* saat memuat dataset.
- [ ] **Health check berhasil:** Membuka `http://127.0.0.1:8000/health` mengembalikan JSON `{"status":"ok"}`.
- [ ] **Frontend berjalan:** Terminal 2 aktif dan `http://localhost:3000` dapat dibuka di browser.
- [ ] **Dashboard terbuka & data termuat:** Halaman `/` menampilkan kartu **Total Reservasi = `119.390`** dan **Tingkat Pembatalan Empiris = `37,04%`**.
- [ ] **Navigasi berfungsi:** Mengklik kelima menu di sidebar dapat membuka halaman masing-masing tanpa halaman `404` atau layar putih (*runtime crash*).
- [ ] **Tidak ada error yang menghambat:** Panel analisis menampilkan data, bukan pesan kegagalan koneksi ke backend.

> **Membedakan Error yang Disengaja vs Error Tidak Diharapkan:**  
> Selama pengujian nanti, beberapa skenario sengaja memicu respons gagal untuk menguji ketahanan sistem—contohnya memilih variabel uji Chi-Square `hotel` sekaligus memfilter `hotel = City Hotel` yang akan menghasilkan **HTTP `422`** (*tabel kontingensi degenerat*) dan menampilkan kotak peringatan di UI. Respons `422` pada skenario tersebut adalah **perilaku normal yang diharapkan**, bukan kerusakan aplikasi. Sebaliknya, kegagalan koneksi jaringan (*network error*), CORS error, atau *crash* JavaScript adalah error yang tidak diharapkan.

---

## 6. Mengenal Navigasi dan Filter Global

### 6.1 Komponen Kerangka Antarmuka (`AppShell` & `PageHeader`)

- **`AppShell`:** Kerangka utama aplikasi yang memuat header atas (menampilkan informasi `α = 0,05 | Confidence Level 95%` dan badge `Target: is_canceled (0 / 1)`), navigasi halaman, serta area konten utama.
- **Sidebar Desktop:** Tampil otomatis di sisi kiri pada layar lebar (`>= 768px`) untuk berpindah antar 5 halaman.
- **Mobile `Sheet` Drawer:** Pada layar sempit/ponsel (`< 768px`), sidebar disembunyikan dan digantikan oleh tombol ikon menu (**"Buka menu navigasi"**) di kiri atas header yang membuka panel navigasi geser (*Sheet drawer*).
- **`PageHeader`:** Bagian kepala di setiap halaman yang menampilkan judul modul, deskripsi singkat, serta badge ukuran sampel aktif (`Sampel: n = ...`) dan jumlah baris nilai hilang yang dikecualikan bila ada.

### 6.2 Komponen `FilterBar` (Filter Populasi Analisis)

Di bagian atas area konten seluruh halaman terdapat panel **Filter Populasi Analisis** (`FilterBar`) yang memiliki kontrol aktual berikut:

| No | Label Kontrol di UI | Parameter Filter | Jenis Input & Pilihan Aktual |
| :-: | :--- | :--- | :--- |
| 1 | **Jenis Hotel (`hotel`)** | `hotel` | Dropdown: `Semua Hotel`, `City Hotel`, `Resort Hotel` |
| 2 | **Status (`is_canceled`)** | `is_canceled` | Dropdown: `Semua Status (0 & 1)`, `Dibatalkan (1)`, `Tidak Dibatalkan (0)` |
| 3 | **Tipe Pelanggan (`customer_type`)** | `customer_type` | Dropdown: `Semua Tipe`, `Transient`, `Transient-Party`, `Contract`, `Group` |
| 4 | **Tipe Deposit (`deposit_type`)** | `deposit_type` | Dropdown: `Semua Deposit`, `No Deposit`, `Non Refund`, `Refundable` |
| 5 | **Segmen Pasar (`market_segment`)** | `market_segment` | Dropdown: `Semua Segmen`, `Online TA`, `Offline TA/TO`, `Groups`, `Direct`, `Corporate`, `Complementary`, `Aviation`, `Undefined` |
| 6 | **Rentang `lead_time` (hari)** | `lead_time_min`, `lead_time_max` | Dua kolom angka (*spinbutton*): `Min (hari)` dan `Maks (hari)` |
| 7 | **Atur Ulang Filter** | — | Tombol aksi untuk menghapus seluruh filter aktif kembali ke kondisi awal |

**Aturan Penting Penggunaan `FilterBar` (Terverifikasi Browser):**
1. **Cara menerapkan `lead_time_min` dan `lead_time_max`:** Setelah mengetik angka pada kolom `Min (hari)` atau `Maks (hari)`, tekan tombol **`Enter`** pada keyboard atau klik di luar kolom input (**`blur`**). **Tidak ada tombol "Terapkan" terpisah** pada `FilterBar`.
2. **Tidak ada filter rentang tanggal:** `FilterBar` tidak menyediakan filter tanggal kedatangan; rentang tanggal (`2015-07-01 s.d. 2017-08-31`) ditampilkan sebagai informasi cakupan observasi pada kartu KPI Dashboard.
3. **Sifat persisten lintas halaman:** Filter yang diaktifkan akan **tetap tersimpan (*persisten*)** ketika Anda berpindah dari satu halaman ke halaman lain, hingga Anda menekan tombol **`Atur Ulang Filter`**.

### 6.3 Perilaku Khusus Filter `is_canceled` dan `IsCanceledIgnoredNotice`

Filter `is_canceled` memiliki aturan metodologis yang berbeda antar halaman:
- **Pada Ringkasan Dashboard (`/`) dan Eksplorasi Dataset (`/eksplorasi-dataset`):** Filter `is_canceled` **diterapkan penuh** untuk menyaring KPI maupun baris tabel pratinjau.
- **Pada Analisis Probabilitas (`/probabilitas`) dan Uji Hipotesis Chi-Square (`/uji-hipotesis`):** Karena perhitungan probabilitas pembatalan dan uji Chi-Square membutuhkan kedua kelompok hasil (`is_canceled = 0` dan `is_canceled = 1`), filter `is_canceled` **diabaikan secara otomatis** dari permintaan API, dan UI menampilkan kotak pemberitahuan kuning `IsCanceledIgnoredNotice` (*"Filter `is_canceled` Dinonaktifkan pada Modul Ini"*).
- **Pada Analisis Lead Time (`/analisis-lead-time`):** Terdapat dua panel dengan perilaku berbeda ketika `is_canceled` aktif:
  - Panel atas (**Distribusi & Histogram `lead_time`** via `/api/v1/distributions`) **tetap menerapkan** filter `is_canceled` untuk menampilkan distribusi deskriptif subkelompok tersebut.
  - Panel bawah (**Uji Mann–Whitney U** via `/api/v1/hypothesis/mann-whitney`) **mengabaikan** filter `is_canceled` karena uji dua kelompok memerlukan kelompok `0` dan `1` sekaligus, serta halaman menampilkan `IsCanceledIgnoredNotice`.
- **Pada Tab Analisis Sensitivitas Duplikasi (`/uji-hipotesis` Tab 2):** Panel sensitivitas selalu membandingkan dataset utuh (`119.390`) vs deduplikasi sementara (`87.396`) dan **tidak dipengaruhi oleh filter apa pun pada `FilterBar`**.

---

## 7. Urutan Pengujian Aplikasi yang Direkomendasikan

Ikuti urutan 7 tahap berikut agar proses pengujian berjalan sistematis dari gambaran umum hingga pemeriksaan sensitivitas. Setiap tahap memiliki panduan individual (`01` hingga `07`) dan dapat dicatat hasilnya pada [TESTING-CHECKLIST.md](../TESTING-CHECKLIST.md).

1. **Tahap 1 — Dashboard Overview** ([01-dashboard-overview.md](./01-dashboard-overview.md)): Memverifikasi KPI utama (`119.390` reservasi), grafik hotel, anomali dataset, dan tampilan *EmptyState*.
2. **Tahap 2 — Analisis Probabilitas** ([02-analisis-probabilitas.md](./02-analisis-probabilitas.md)): Menguji proporsi pembatalan empiris menurut `hotel`, `customer_type`, `deposit_type`, dan `market_segment`, serta pengabaian filter `is_canceled`.
3. **Tahap 3 — Confidence Interval** ([03-confidence-interval.md](./03-confidence-interval.md)): Menguji Wilson *Confidence Interval* (`90%`, `95%`, `99%`) yang terintegrasi di halaman `/probabilitas` dan cara membaca rentang ketidakpastian estimasi.
4. **Tahap 4 — Uji Hipotesis Chi-Square** ([04-uji-hipotesis.md](./04-uji-hipotesis.md)): Menguji asosiasi kategorikal di `/uji-hipotesis` (Tab 1), ukuran efek *Cramér's V*, mekanisme *Monte Carlo* pada sel jarang (`market_segment`), serta penanganan HTTP `422` pada tabel degenerat.
5. **Tahap 5 — Analisis Lead Time & Mann–Whitney U** ([05-analisis-lead-time.md](./05-analisis-lead-time.md)): Menguji perubahan jumlah `bins` histogram, statistik deskriptif `lead_time`, uji Mann–Whitney U (`two-sided`, `greater`, `less`), dan *rank-biserial correlation*.
6. **Tahap 6 — Eksplorasi Dataset & Metadata** ([06-eksplorasi-dataset.md](./06-eksplorasi-dataset.md)): Menguji paginasi tabel (`25` baris/halaman), profil 32 kolom, *missing values*, dan penandaan *data leakage* (`reservation_status` & `reservation_status_date`).
7. **Tahap 7 — Analisis Sensitivitas Duplikasi** ([07-analisis-sensitivitas.md](./07-analisis-sensitivitas.md)): Menguji Tab 2 di `/uji-hipotesis` untuk membandingkan hasil dataset penuh (`119.390`) vs deduplikasi sementara (`87.396`) beserta interpretasi selisih ($\Delta$).

---

## 8. Memahami Status Pengujian dan Cara Mencatat Hasil

Saat mengisi lembar pemeriksaan (*testing checklist*), gunakan empat status baku berikut:

| Status | Definisi | Contoh Singkat |
| :---: | :--- | :--- |
| **`PASS`** | Fitur berjalan sesuai langkah dan hasil aktual cocok dengan hasil yang diharapkan. | Memilih `confidence_level = 99%` di `/probabilitas` memperlebar rentang CI overall menjadi `36,68% – 37,40%`. |
| **`FAIL`** | Fitur gagal berjalan, angka berbeda dari perhitungan backend, atau muncul *error* yang tidak semestinya. | Tombol `Atur Ulang Filter` diklik tetapi filter `hotel` tidak kembali ke `Semua Hotel`. |
| **`BLOCKED`** | Skenario belum dapat diuji karena prasyarat atau layanan pendukung belum tersedia. | Pengujian halaman frontend tidak bisa dijalankan karena server backend di port `8000` belum dinyalakan. |
| **`NOT APPLICABLE`** | Skenario tidak berlaku untuk konfigurasi, halaman, atau mode tampilan yang sedang diuji. | Menguji pembukaan *mobile Sheet drawer* saat browser berada pada mode layar penuh desktop `1440px`. |

**Format Pencatatan Hasil Pengujian:**
Untuk setiap skenario, catat 5 elemen berikut:
1. **Skenario Pengujian:** Apa tindakan dan input/filter yang diberikan.
2. **Hasil yang Diharapkan:** Angka atau respons UI yang seharusnya muncul.
3. **Hasil Aktual:** Apa yang benar-benar tampil di layar browser.
4. **Status:** `PASS` / `FAIL` / `BLOCKED` / `NOT APPLICABLE`.
5. **Bukti / Catatan Temuan:** Catatan tambahan (misalnya pesan peringatan yang muncul atau perilaku viewport tertentu).

---

## 9. Catatan dan Keterbatasan Pengujian

Perhatikan fakta implementasi dan temuan verifikasi browser berikut agar tidak terjadi salah tafsir saat pengujian:

1. **Integrasi *Confidence Interval* di `/probabilitas`:** *Confidence Interval* bukan halaman terpisah. Di tab *Network* browser, halaman `/probabilitas` memanggil endpoint `GET /api/v1/probability` yang sudah menyertakan batas bawah dan atas Wilson CI (UI tidak memanggil `/api/v1/confidence-interval` secara terpisah).
2. **Analisis Sensitivitas Tidak Terpengaruh `FilterBar`:** Tab **Analisis Sensitivitas Duplikasi** di `/uji-hipotesis` selalu memanggil `GET /api/v1/sensitivity/duplicates` tanpa parameter filter untuk menjaga perbandingan global `119.390` vs `87.396` baris.
3. **Respons HTTP `422` pada Input Statistik Degenerat:** Ketika kombinasi filter menyebabkan salah satu dimensi tabel kontingensi memiliki kurang dari 2 kategori teramati (misalnya menguji Chi-Square variabel `hotel` saat filter `hotel = City Hotel` aktif), backend mengembalikan HTTP `422` dan UI menampilkan komponen `ErrorState` (*"Sampel Tidak Mencukupi untuk Pengujian Statistik"*). Ini merupakan proteksi integritas statistik yang disengaja.
4. **Temuan Minor Tampilan Tablet (`768px`):** Pada lebar layar tablet `768px`, sidebar desktop sudah aktif sehingga ruang horizontal untuk komponen tab (`TabsList`) pada halaman `/eksplorasi-dataset` menjadi agak sempit dan sedikit terpotong (*clipping*) dengan scrollbar horizontal. Pada desktop (`1440px`) dan mobile (`390px`), tab tampil utuh tanpa terpotong.
5. **Satu Pesan Console `404` Resource Awal:** Pada konsol pengembang browser dapat terlihat satu pesan `Failed to load resource: 404 (Not Found)` saat pemuatan awal yang belum teridentifikasi penyebab pastinya; pesan ini tidak memengaruhi fungsi halaman, grafik, maupun pemanggilan API statistik.
6. **Skenario Backend Mati (*Network Error*):** Skenario mematikan server backend di tengah sesi pengujian browser tidak dijalankan secara langsung saat *Live Browser Verification* agar tidak mengganggu sesi aktif, namun penanganannya telah tersedia pada klien API (`ApiClientError` jenis `"network"`).

---

## 10. Referensi Dokumentasi

Gunakan tautan berikut untuk melihat rincian instalasi, kontrak API, maupun landasan teori rumus statistik:

- **Dokumentasi Utama & Setup:**
  - [README Utama Proyek](../../README.md)
  - [README Backend FastAPI](../../backend/README.md)
  - [README Frontend Next.js](../../frontend/README.md)
- **Spesifikasi Metodologi & Kontrak API:**
  - [06 — Metodologi Statistik](../06-statistical-methodology.md)
  - [08 — Alur Aplikasi](../08-application-flow.md)
  - [09 — Panduan UI/UX](../09-UI-UX-guidelines.md)
  - [10 — Kontrak API (v1.1)](../10-API-contract.md)
- **Seri Referensi Statistik & Implementasi Backend (`docs/referensi-statistik/`):**
  - [Direktori Referensi Statistik](../referensi-statistik/)
  - [01 — Landasan Metodologi dan Data](../referensi-statistik/01-landasan-metodologi-dan-data.md)
  - [02 — Statistik Deskriptif dan Probabilitas](../referensi-statistik/02-statistik-deskriptif-dan-probabilitas.md)
  - [03 — Uji Chi-Square, Fisher's Exact Test, Monte Carlo Chi-Square, dan Cramér's V](../referensi-statistik/03-uji-chi-square-fisher-monte-carlo-cramers-v.md)
  - [04 — Uji Mann–Whitney U dan Rank-Biserial Correlation](../referensi-statistik/04-mann-whitney-dan-rank-biserial.md)
  - [05 — Sensitivitas Duplikasi dan Arsitektur API](../referensi-statistik/05-sensitivitas-duplikasi-dan-arsitektur-api.md)
- **Direktori Panduan Pengujian:**
  - [Direktori Panduan Pengujian (`docs/panduan-pengujian/`)](./)
