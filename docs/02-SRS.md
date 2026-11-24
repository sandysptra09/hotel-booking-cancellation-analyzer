# 02 — Software Requirements Specification (SRS)

## 1. Konteks Sistem
Aplikasi analitik berbasis browser dengan frontend Next.js (TypeScript, Tailwind CSS, shadcn/ui, Recharts, Lucide Icons, Zod, TanStack Query; UI utama dalam Bahasa Indonesia) dan backend FastAPI. Backend memuat dataset CSV *read-only* dari `backend/data/raw/hotel_bookings.csv` (menyimpan artefak terproses terpisah di `backend/data/processed/` dan laporan di `backend/data/reports/`) serta menghitung seluruh hasil statistik. Tidak diperlukan database untuk MVP.

## 2. Perilaku Fungsional

### 2.1 Siklus Hidup Dataset
- Memuat CSV yang dikonfigurasi saat startup backend atau melalui layanan data terkontrol.
- Memvalidasi kolom wajib dan nilai yang didukung.
- Menjaga file sumber tetap tidak berubah.
- Mengekspos metadata dan status validasi.
- Gagal secara jelas jika dataset hilang atau tidak valid.

### 2.2 Filter Bersama (*Shared Filtering*)
Filter awal yang didukung:
- `hotel`: City Hotel / Resort Hotel
- `is_canceled`: all / canceled / not canceled
- `customer_type`
- `deposit_type`
- `market_segment`
- rentang numerik opsional untuk `lead_time`

Hanya terapkan filter yang didukung oleh endpoint terkait. Validasi nilai dan rentang yang diizinkan. Semantik filter yang sama harus digunakan di seluruh API. Secara khusus, filter `is_canceled` **tidak** boleh diterapkan secara global pada endpoint yang membutuhkan kedua kelas *outcome* (`0` dan `1`), seperti estimasi probabilitas pembatalan dan uji hipotesis; lihat matriks filter per-endpoint pada `docs/10-API-contract.md`.

### 2.3 Dashboard
Menampilkan total pemesanan, pemesanan dibatalkan, pemesanan tidak dibatalkan, tingkat pembatalan, distribusi hotel, dan cakupan tanggal dataset jika tersedia.

### 2.4 Probabilitas
Menampilkan probabilitas empiris pembatalan secara keseluruhan dan probabilitas bersyarat (*conditional probabilities*) menurut kategori yang dipilih. Menyertakan pembilang (*numerator*), penyebut (*denominator*), dan `n`.

### 2.5 Inferensi
Menyediakan *Chi-Square independence test* dan *Mann–Whitney U test* beserta detail uji, asumsi, *effect size*, dan interpretasi.

### 2.6 Dataset Explorer
Menampilkan skema, statistik deskriptif, ringkasan *missing values*, dan baris data terpaginasi. Jangan pernah mengembalikan payload seluruh dataset tanpa batas.

## 3. Aturan Validasi Data
- `is_canceled` harus bernilai biner `0`/`1` setelah parsing.
- `hotel` harus memuat kategori hotel yang dikenali atau dilaporkan sebagai nilai tak terduga.
- Kolom analisis numerik harus dapat di-parse.
- *Missingness* harus diukur sebelum imputasi atau pengecualian apa pun.
- Baris duplikat harus dihitung dan diselidiki, bukan dihapus secara otomatis.
- Catatan tidak valid harus ditangani sesuai kebijakan terdokumentasi dan dihitung jumlahnya.

## 4. Penanganan Error
Gunakan respons error JSON yang konsisten. Contoh:
- `400`: filter atau parameter tidak valid
- `404`: sumber daya/kategori yang diminta tidak ditemukan
- `422`: permintaan tidak valid secara statistik atau data tidak mencukupi
- `500`: error server tak terduga (tanpa membocorkan *stack trace*)

## 5. Batasan
- Tidak ada autentikasi pada MVP.
- Tidak ada database pada MVP.
- Tidak ada ML prediktif.
- Tidak ada perhitungan statistik langsung di frontend.
- CSV merupakan format data sumber.

## 6. Asumsi Operasional
- File dataset yang valid disediakan secara lokal oleh pemilik proyek.
- Frontend dan backend berjalan sebagai layanan lokal terpisah selama pengembangan.
- Deployment bersifat opsional dan dikonfigurasi hanya setelah penerimaan lokal.
