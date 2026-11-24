# 04 — Kamus Data dan Asal-Usul (*Provenance*)

## 1. Sumber
Publikasi penelitian:
- Antonio, N., de Almeida, A., & Nunes, L. (2019). *Hotel booking demand datasets*. Data in Brief, 22, 41–49.
- DOI: https://doi.org/10.1016/j.dib.2018.11.126
- ScienceDirect: https://www.sciencedirect.com/science/article/pii/S2352340918315191

Unduhan praktis:
- Halaman dataset Kaggle: https://www.kaggle.com/datasets/jessemostipak/hotel-booking-demand

Lokasi repositori lokal:
- PDF referensi lokal: `references/papers/hotel-booking-demand-datasets.pdf`
- Path standar dataset mentah (*read-only*): `backend/data/raw/hotel_bookings.csv`
- Direktori keluaran terproses: `backend/data/processed/`
- Direktori laporan validasi & kualitas: `backend/data/reports/`

Catat tanggal unduhan aktual, nama file, ukuran file, dan *checksum* pada *data manifest* proyek. Verifikasi file CSV yang diunduh terhadap data yang dijelaskan dalam publikasi. File gabungan yang umum didistribusikan bernama `hotel_bookings.csv`.

## 2. Profil Dataset yang Umum Dilaporkan
Dataset gabungan yang umum didistribusikan dilaporkan memiliki:
- 119,390 catatan pemesanan
- 31 kolom
- 40,060 catatan Resort Hotel
- 79,330 catatan City Hotel
- tanggal kedatangan mencakup 1 Juli 2015 hingga 31 Agustus 2017

Nilai-nilai ini merupakan nilai referensi untuk validasi, **bukan nilai untuk di-hardcode**. Jangan mengasumsikan jumlah kolom sebelum memeriksa dataset aktual pada Phase 01 (catatan: referensi ini menyebut 31 kolom sementara Bagian 3 di bawah mencantumkan 32 field termasuk `hotel`). Verifikasi skema aktual dari `backend/data/raw/hotel_bookings.csv` selama Phase 01 dan jelaskan setiap perbedaan dari suplemen publikasi setelah terverifikasi.

## 3. Kolom Utama (*Key Fields*)

| Field | Makna | Tipe Umum | Peran |
|---|---|---|---|
| `hotel` | Jenis hotel | kategorikal | pengelompokan (*grouping*) |
| `is_canceled` | Indikator pembatalan | biner | variabel hasil (*outcome*) |
| `lead_time` | Jumlah hari antara pemesanan dan kedatangan | numerik integer | pembanding (*comparison*) |
| `arrival_date_year` | Tahun kedatangan | integer | deskriptif |
| `arrival_date_month` | Bulan kedatangan | kategorikal | deskriptif |
| `arrival_date_week_number` | Nomor minggu kedatangan | integer | deskriptif |
| `arrival_date_day_of_month` | Tanggal hari kedatangan | integer | deskriptif |
| `stays_in_weekend_nights` | Jumlah malam akhir pekan | integer | deskriptif |
| `stays_in_week_nights` | Jumlah malam hari kerja | integer | deskriptif |
| `adults` | Jumlah tamu dewasa | integer | deskriptif |
| `children` | Jumlah anak-anak | numerik | deskriptif; periksa *missing* |
| `babies` | Jumlah bayi | integer | deskriptif |
| `meal` | Paket makan (*meal package*) | kategorikal | deskriptif |
| `country` | Negara tamu | kategorikal | opsional; periksa *missingness* |
| `market_segment` | Segmen pasar pemesanan | kategorikal | pengelompokan eksploratori |
| `distribution_channel` | Saluran distribusi pemesanan | kategorikal | opsional |
| `is_repeated_guest` | Indikator tamu berulang | biner | sekunder |
| `previous_cancellations` | Jumlah pembatalan sebelumnya | integer | sekunder |
| `previous_bookings_not_canceled` | Pemesanan sebelumnya yang tidak dibatalkan | integer | sekunder |
| `reserved_room_type` | Kategori kamar yang dipesan | kategorikal | opsional |
| `assigned_room_type` | Kategori kamar yang diberikan | kategorikal | opsional |
| `booking_changes` | Jumlah perubahan pemesanan | integer | opsional |
| `deposit_type` | Jenis kebijakan deposit | kategorikal | pengelompokan eksploratori |
| `agent` | Pengidentifikasi agen | numerik/kategorikal | opsional; periksa *missing* |
| `company` | Pengidentifikasi perusahaan | numerik/kategorikal | opsional; periksa *missing* |
| `days_in_waiting_list` | Jumlah hari di daftar tunggu | integer | opsional |
| `customer_type` | Kategori pelanggan | kategorikal | pengelompokan utama |
| `adr` | Rata-rata tarif harian (*Average daily rate*) | numerik | sekunder |
| `required_car_parking_spaces` | Jumlah ruang parkir yang diminta | integer | opsional |
| `total_of_special_requests` | Jumlah permintaan khusus | integer | sekunder |
| `reservation_status` | Status akhir reservasi | kategorikal | *leakage* / kecualikan sebagai prediktor |
| `reservation_status_date` | Tanggal status ditetapkan | tanggal (*date*) | *leakage* / kecualikan sebagai prediktor |

Skema yang tepat harus dibaca dari file aktual; tabel ini merupakan panduan referensi, bukan pengganti inspeksi langsung.

## 4. Data Manifest
Buat `backend/data/reports/data_manifest.json` atau yang setara dengan isi:
- URL sumber
- tanggal unduhan (ISO 8601)
- nama file asli
- ukuran file dalam byte
- *checksum* SHA-256
- jumlah baris dan kolom
- nama-nama kolom
- stempel waktu (*timestamp*) validasi
- versi preprocessing

Jangan melakukan commit otomatis terhadap dataset mentah (`backend/data/raw/`) maupun data terproses (`backend/data/processed/`) ke Git kecuali pemilik repositori secara eksplisit memilih untuk melakukannya dan batasan lisensi/ukuran telah diperiksa. Sediakan instruksi untuk menempatkan CSV mentah secara lokal.
