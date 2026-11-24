# 06 — Panduan Pengujian Eksplorasi Dataset (`/eksplorasi-dataset`)

Panduan ini memandu anggota kelompok dalam menguji halaman **Eksplorasi Dataset & Metadata** (`/eksplorasi-dataset`) pada aplikasi **Hotel Booking Cancellation Analyzer**, memeriksa baris data terpaginasi, memahami profil 32 kolom, *missing values*, anomali, serta penandaan *data leakage*.

---

## 1. Tujuan Pengujian

- **Tujuan halaman:** Memberikan transparansi penuh terhadap data historis yang dianalisis tanpa memuat seluruh `119.390` baris sekaligus ke browser, sekaligus menampilkan profil kualitas seluruh 32 kolom.
- **Route aktual:** `/eksplorasi-dataset`
- **Endpoint backend yang digunakan:**
  - Tab 1 (**Pratinjau Data Terpaginasi**): `GET /api/v1/dataset`
  - Tab 2 (**Skema, Missingness & Kualitas Data**): `GET /api/v1/dataset/metadata`

---

## 2. Persiapan Pengujian

1. Pastikan server backend (`http://127.0.0.1:8000`) dan frontend (`http://localhost:3000`) sudah berjalan sesuai [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md#4-menjalankan-aplikasi).
2. Buka halaman `/eksplorasi-dataset` melalui menu **Eksplorasi Dataset** di sidebar.
3. Pastikan `FilterBar` dalam kondisi awal (klik `Atur Ulang Filter` bila ada filter aktif).

---

## 3. Mengenal Komponen Halaman

| Komponen / Elemen UI Aktual | Peran pada `/eksplorasi-dataset` |
| :--- | :--- |
| **`AppShell` & `PageHeader`** | Kerangka navigasi dan judul **"Eksplorasi Dataset & Metadata"** beserta badge `Sampel: n = 119.390` (mengikuti jumlah baris cocok pada tab Pratinjau). |
| **`FilterBar`** | Filter global di atas halaman (memengaruhi Tab 1 **Pratinjau Data**, **tidak** memengaruhi Tab 2 **Metadata**). |
| **Tabs Navigasi (`TabsList`)** | Dua tab: **`Pratinjau Data Terpaginasi`** (default) dan **`Skema, Missingness & Kualitas Data`**. *(Catatan: pada tablet `768px`, terdapat clipping minor di tepi kanan tab ini).* |
| **`DatasetPreviewPanel`** | Panel Tab 1 berisi deskripsi halaman (`halaman X dari Y`), tombol **`Sebelumnya`** & **`Berikutnya`**, serta tabel 10 kolom ringkas (`25` baris/halaman). |
| **`DatasetMetadataPanel`** | Panel Tab 2 berisi 4 `KpiCard` ringkasan dataset penuh & anomali, serta tabel profil 32 kolom (`Nama Kolom`, `Tipe Data`, `Valid`, `Missing`, `% Missing`, dan `Status` dengan badge `Leakage (Dikecualikan)` / `Target Outcome` / `Tersedia`). |
| **`MethodologyNote`** | Catatan di bagian bawah halaman bahwa dataset mentah tidak dimodifikasi dan tidak dikirim sekaligus ke browser. |

---

## 4. Memahami Dataset

- **Ukuran & Cakupan:** `119.390` baris, `32` kolom CSV (`31` variabel publikasi Antonio et al., 2019 + kolom `hotel`), periode kedatangan `2015-07-01` s.d. `2017-08-31`.
- **Unit Observasi & Target:** Setiap baris merepresentasikan satu catatan reservasi hotel dengan target biner `is_canceled` (`1` = dibatalkan, `0` = tidak dibatalkan).
- **Mengapa `reservation_status` & `reservation_status_date` berstatus *Leakage*?** Karena kedua kolom tersebut mencatat status akhir aktual (`Check-Out`, `Canceled`, `No-Show`) dan tanggal penetapan status setelah hasil terjadi, sehingga dilarang dipakai sebagai variabel penjelas analisis pembatalan.

---

## 5. Simulasi *Preview Dataset* (Tab 1: `DatasetPreviewPanel`)

1. Pastikan tab **`Pratinjau Data Terpaginasi`** aktif pada kondisi tanpa filter.
2. **Kolom yang ditampilkan:** Tabel menampilkan **10 kolom ringkas** (`hotel`, `is_canceled`, `lead_time`, `arrival_date_year`, `arrival_date_month`, `customer_type`, `deposit_type`, `market_segment`, `adr`, `total_of_special_requests`) agar tetap terbaca rapi secara horizontal.
3. **Paginasi (`25` baris per halaman):**
   - Keterangan awal: `Menampilkan halaman 1 dari 4.776 (total 119.390 baris cocok). Hanya 25 baris per halaman yang diambil dari backend.`
   - Tombol **`Sebelumnya`** dalam keadaan nonaktif (`disabled`) di halaman 1.
4. **Berpindah halaman:** Klik **`Berikutnya`** $\to$ halaman berubah menjadi `2 dari 4.776` (`GET /api/v1/dataset?page=2&page_size=25`), dan tombol **`Sebelumnya`** aktif kembali.
5. **Nilai kosong:** Jika ada nilai `null` pada kolom yang ditampilkan, UI menampilkannya sebagai tanda **`—`**.

---

## 6. Simulasi Filter Dataset (`FilterBar`)

Perilaku `FilterBar` pada kedua tab `/eksplorasi-dataset` berbeda:
- **Tab 1 (`DatasetPreviewPanel`):** Mengikuti **seluruh 7 filter** `FilterBar` (`hotel`, `is_canceled`, `customer_type`, `deposit_type`, `market_segment`, serta `lead_time_min` & `lead_time_max` yang diterapkan via **`Enter`** atau **`blur`**).
  - *Contoh uji:* Pilih `Jenis Hotel = City Hotel` $\to$ total baris cocok berubah menjadi `79.330` (`3.174` halaman).
  - *Contoh filter `is_canceled`:* Pilih `Dibatalkan (1)` $\to$ seluruh baris pada tabel pratinjau menampilkan `is_canceled = 1` (`44.224` baris).
  - Klik **`Atur Ulang Filter`** untuk mengembalikan `119.390` baris.
- **Tab 2 (`DatasetMetadataPanel`):** Memanggil `GET /api/v1/dataset/metadata` **tanpa filter**, sehingga selalu menampilkan profil dataset penuh (`119.390` baris, `32` kolom) meskipun `FilterBar` sedang aktif.

---

## 7. Simulasi Metadata Kolom (Tab 2: `DatasetMetadataPanel`)

1. Klik tab **`Skema, Missingness & Kualitas Data`**.
2. Periksa **4 `KpiCard`** di bagian atas:
   - `Total Baris Dataset Penuh`: **`119.390`** (`File mentah tetap read-only`)
   - `Jumlah Kolom`: **`32`** (`Terverifikasi pada Phase 01`)
   - `Duplikasi Baris Persis`: **`31.994`** (`Dipertahankan pada dataset utama`)
   - `Anomali Domain (adr < 0 / Tamu 0)`: **`1 / 180`** (`Didokumentasikan tanpa penghapusan`)
3. Gulir tabel **Skema Kolom, Missingness & Penandaan Outcome Leakage** (`32` baris kolom) dan verifikasi kolom dengan *missing values*:

| Nama Kolom | Valid | Missing | % Missing | Penjelasan Kontekstual |
| :--- | :---: | :---: | :---: | :--- |
| **`children`** | `119.386` | **`4`** | `0,00%` | 4 baris bernilai `"NA"` pada CSV asli. |
| **`country`** | `118.902` | **`488`** | `0,41%` | Kode negara tidak tercatat (`"NULL"`). |
| **`agent`** | `103.050` | **`16.340`** | `13,69%` | Umumnya pemesanan langsung tanpa agen (`"NULL"`). |
| **`company`** | `6.797` | **`112.593`** | `94,31%` | Mayoritas pemesanan non-korporat sehingga tidak memiliki ID perusahaan (`"NULL"`). |

*(28 kolom lainnya memiliki `0` missing values, termasuk keenam kolom wajib MVP).*

---

## 8. Memahami *Leakage*

- **Definisi:** *Data leakage* terjadi jika variabel yang berisi atau mengikuti informasi hasil akhir (`is_canceled`) dipakai sebagai variabel penjelas.
- **Penandaan di UI:** Pada tabel metadata, `reservation_status` dan `reservation_status_date` ditandai badge merah **`Leakage (Dikecualikan)`**, `is_canceled` ditandai **`Target Outcome`**, dan 29 kolom lainnya bertanda **`Tersedia`**.
- **Mengapa tetap ada di dataset & eksplorasi?** Kedua kolom tersebut adalah bagian asli dari dataset historis dan sah untuk diinspeksi pada metadata kualitas data, tetapi **diblokir secara otomatis** oleh backend pada seluruh endpoint probabilitas dan uji hipotesis. *(Aplikasi ini adalah alat analisis statistik deskriptif/inferensial, bukan sistem prediksi machine learning).*

---

## 9. Memahami Anomali dan Kualitas Data

| Istilah | Angka Aktual | Makna & Perbedaannya |
| :--- | :---: | :--- |
| **Missing Value** | `4` (`children`), `488` (`country`), `16.340` (`agent`), `112.593` (`company`) | Nilai sel kosong / `"NA"` / `"NULL"` yang dinormalisasi menjadi `null`; ditangani dengan *complete-case analysis* per variabel. |
| **Anomali Domain** | `adr < 0` (`1` baris), `total tamu = 0` (`180` baris) | Nilai sah secara tipe data tetapi tidak lazim secara domain perhotelan; dipertahankan apa adanya tanpa penghapusan paksa. |
| **Exact Duplicate** | `31.994` baris tambahan | Baris yang identik di seluruh 32 kolom; dipertahankan pada dataset utama karena ketiadaan ID unik, dan dievaluasi terpisah di tab **Analisis Sensitivitas Duplikasi** (`/uji-hipotesis`). |

---

## 10. Skenario Interpretasi

- **Mengapa `company` memiliki missing `94,31%`?** Karena mayoritas reservasi hotel bersifat individu/non-perusahaan, sehingga tidak adanya ID perusahaan bukan berarti seluruh baris tersebut rusak.
- **Mengapa kolom *leakage* tetap tampil di metadata?** Untuk transparansi audit skema 32 kolom sekaligus menegaskan kepada pembaca kolom mana yang diblokir dari analisis prediktor.
- **Mengapa jumlah baris Tab 1 berubah saat filter aktif sedangkan Tab 2 tetap `119.390`?** Karena Tab 1 (`/api/v1/dataset`) menyaring baris sesuai `FilterBar`, sedangkan Tab 2 (`/api/v1/dataset/metadata`) melaporkan profil global dataset mentah.
- **Mengapa *preview* hanya menampilkan 10 kolom & 25 baris?** Untuk menjaga performa browser dan keterbacaan tabel tanpa mengunduh 119.390 baris sekaligus.

---

## 11. *Edge Cases* dan Keterbatasan

- **Halaman terakhir paginasi:** Pada halaman `4.776` (tanpa filter), tombol **`Berikutnya`** menjadi nonaktif (`disabled`). *(Catatan: jika filter memperkecil jumlah halaman saat Anda sedang berada di nomor halaman yang lebih tinggi, gunakan tombol `Sebelumnya` atau `Atur Ulang Filter` untuk kembali ke halaman valid).*
- **Filter menghasilkan 0 baris:** Masukkan `lead_time_min = 999` (+ Enter) $\to$ Tab 1 menampilkan **`EmptyState`** dengan tombol `Atur Ulang Filter`.
- **Responsivitas tablet `768px`:** `TabsList` pada `/eksplorasi-dataset` dapat mengalami *clipping* ringan dengan scrollbar horizontal di `768px`, namun tampil rapi di desktop (`1440px`) dan mobile (`390px`).
- **State *Loading* & *Error*:** Menampilkan `LoadingState` saat memuat dan `ErrorState` bila request gagal *(skenario backend mati belum diuji langsung di sesi browser sebelumnya)*.

---

## 12. Pertanyaan Presentasi dan Jawaban

1. **Apa unit observasi dataset ini?**  
   Satu baris merepresentasikan satu catatan transaksi pemesanan hotel (`reservation row`).
2. **Mengapa terdapat 32 kolom, padahal publikasi menyebut 31 variabel?**  
   Publikasi awal mendeskripsikan 31 variabel pada dua tabel terpisah; saat digabungkan menjadi satu CSV (`hotel_bookings.csv`), ditambahkan kolom `hotel` sehingga totalnya 32 kolom.
3. **Apa arti `is_canceled`?**  
   Variabel target biner: `1` = reservasi dibatalkan, `0` = tidak dibatalkan.
4. **Apa itu *missing value*, dan mengapa `company` hilang hingga `94,31%`?**  
   Nilai sel yang tidak terisi (`NA`/`NULL`). Pada `company`, tingginya nilai kosong wajar karena sebagian besar tamu memesan sebagai individu/agen, bukan akun korporat.
5. **Mengapa `reservation_status` dianggap *leakage*?**  
   Karena nilainya (`Check-Out`, `Canceled`, `No-Show`) berkorespondensi 1-ke-1 dengan hasil akhir `is_canceled` dan baru diketahui setelah status akhir terjadi.
6. **Apa perbedaan anomali domain dan duplikasi eksak?**  
   Anomali domain menyangkut nilai ekstrem/tak lazim dalam satu baris (`adr < 0`, tamu `0`), sedangkan duplikasi eksak terjadi ketika seluruh nilai 32 kolom pada satu baris identik dengan baris lain.
7. **Mengapa duplikasi tidak langsung dihapus?**  
   Karena dataset tidak memiliki ID reservasi unik, sehingga baris identik bisa merupakan pemesanan rombongan/grup yang sah; dampaknya dievaluasi terpisah pada analisis sensitivitas.
8. **Mengapa *preview* hanya menampilkan 25 baris per halaman dan 10 kolom?**  
   Agar browser tetap ringan dan cepat tanpa mengambil `119.390` baris sekaligus.

---

## 13. Checklist Pengujian Eksplorasi Dataset

| ID | Skenario | Langkah / Hasil yang Diharapkan | Status |
| :-: | :--- | :--- | :---: |
| `EXP-01` | Buka `/eksplorasi-dataset` | Halaman terbuka tanpa error; Tab `Pratinjau Data Terpaginasi` aktif. | `Belum Diuji` |
| `EXP-02` | Verifikasi *preview* awal | `halaman 1 dari 4.776 (total 119.390 baris cocok)`, `25` baris tampil, `Sebelumnya` nonaktif. | `Belum Diuji` |
| `EXP-03` | Klik `Berikutnya` (halaman 2) | Halaman berubah menjadi `2 dari 4.776`; tombol `Sebelumnya` aktif. | `Belum Diuji` |
| `EXP-04` | Klik `Sebelumnya` (kembali ke 1) | Halaman kembali ke `1 dari 4.776`. | `Belum Diuji` |
| `EXP-05` | Uji filter kategori (`hotel = City Hotel`) | Total baris cocok menjadi `79.330` (`3.174` halaman). | `Belum Diuji` |
| `EXP-06` | Uji filter `is_canceled = 1` | Seluruh baris tampil memiliki `is_canceled = 1` (`44.224` baris). | `Belum Diuji` |
| `EXP-07` | Uji filter numerik (`lead_time_min = 100` + Enter) | Hanya baris dengan `lead_time >= 100` yang tampil. | `Belum Diuji` |
| `EXP-08` | Klik `Atur Ulang Filter` | Kembali ke `119.390` baris (`4.776` halaman). | `Belum Diuji` |
| `EXP-09` | Uji *EmptyState* (`lead_time_min = 999` + Enter) | `EmptyState` tampil dengan tombol `Atur Ulang Filter`. | `Belum Diuji` |
| `EXP-10` | Buka Tab `Skema, Missingness & Kualitas Data` | 4 `KpiCard` (`119.390`, `32`, `31.994`, `1 / 180`) dan 32 baris kolom tampil. | `Belum Diuji` |
| `EXP-11` | Verifikasi *missing values* di tabel metadata | `children` (`4`), `country` (`488`), `agent` (`16.340`), `company` (`112.593`). | `Belum Diuji` |
| `EXP-12` | Verifikasi badge *leakage* | `reservation_status` & `reservation_status_date` berbadge `Leakage (Dikecualikan)`. | `Belum Diuji` |
| `EXP-13` | Pastikan Tab Metadata tidak terfilter `FilterBar` | Saat `hotel = City Hotel` aktif, Tab Metadata tetap menampilkan `119.390` baris. | `Belum Diuji` |
| `EXP-14` | Cek responsivitas & console | Tidak ada error JS/CORS tak terduga; catat perilaku tab pada `768px` bila diuji di tablet. | `Belum Diuji` |

---

## 14. Referensi

- [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md)
- [07 — Panduan Pengujian Analisis Sensitivitas](./07-analisis-sensitivitas.md)
- [06 — Metodologi Statistik](../06-statistical-methodology.md)
- [07 — Arsitektur Sistem](../07-system-architecture.md)
- [10 — Kontrak API (v1.1)](../10-API-contract.md)
- [01 — Landasan Metodologi dan Data (Referensi Statistik)](../referensi-statistik/01-landasan-metodologi-dan-data.md)
