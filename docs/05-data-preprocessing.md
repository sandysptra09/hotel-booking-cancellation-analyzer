# 05 — Protokol Preprocessing Data dan Kualitas

## 1. Prinsip
Pertahankan file sumber mentah di `backend/data/raw/hotel_bookings.csv` sebagai *read-only* dan jangan pernah memodifikasinya. Simpan setiap artefak turunan atau terproses secara terpisah di `backend/data/processed/`, serta simpan laporan validasi/kualitas di `backend/data/reports/`. Dataset mentah dan keluaran terproses tidak boleh di-commit ke Git secara otomatis. Preprocessing harus bersifat deterministik, terdokumentasi, dan dapat diuji. Jangan pernah menghapus baris atau mengisi *missing values* secara diam-diam.

## 2. Inspeksi Phase 1
Hasilkan:
- pemeriksaan keberadaan file dan *encoding*
- jumlah baris/kolom
- nama kolom persis
- tipe data yang diinferensi dan dinormalisasi
- baris awal/akhir untuk pemeriksaan kewajaran (*sanity checking*)
- jumlah dan persentase *missing* per kolom
- jumlah baris duplikat persis (*exact duplicate-row count*)
- nilai unik untuk kolom kategorikal/biner utama
- rentang numerik dan nilai mencurigakan
- jumlah kelas target

## 3. Validasi
Kolom wajib untuk MVP:
- `is_canceled`
- `hotel`
- `lead_time`
- `customer_type`
- `deposit_type`
- `market_segment`

Jika salah satu kolom wajib tidak ada, hentikan analisis dan laporkan masalahnya. Validasi nilai `is_canceled` adalah `0`/`1`. Periksa nilai `lead_time` yang negatif atau tidak masuk akal serta label kategori yang tidak terduga.

## 4. Missing Values
- Ukur *missingness* sebelum filtering.
- Jangan melakukan imputasi nilai secara global untuk MVP.
- Untuk setiap analisis, gunakan hanya kasus lengkap (*complete cases*) untuk variabel yang dibutuhkan oleh analisis tersebut.
- Laporkan ukuran sampel yang dihasilkan serta jumlah data yang dikecualikan/*missing*.
- Perlakukan kategori *missing* sebagai kategori terpisah hanya apabila memiliki justifikasi substantif dan dilabeli dengan jelas; jangan mengubah nilai null secara diam-diam menjadi string `"nan"`.

## 5. Baris Duplikat
Hitung dan selidiki duplikat. Jangan menghapusnya secara otomatis. Tentukan apakah duplikat tersebut merupakan duplikat tidak disengaja atau catatan berulang yang sah menggunakan pengidentifikasi yang tersedia dan dokumentasi sumber. Jika penentuan yang andal tidak dapat dilakukan, pertahankan duplikat tersebut dan ungkapkan keterbatasannya.

## 6. Pencegahan Leakage
Kecualikan `reservation_status` dan `reservation_status_date` dari analisis penjelas terhadap `is_canceled`. Keduanya mengungkap atau mengikuti *outcome* pemesanan dan akan membuat perbandingan menjadi sirkular atau menyesatkan.

## 7. Kolom Turunan (*Derived Fields*)
Kolom turunan hanya diizinkan apabila definisinya eksplisit dan teruji. Pertahankan kolom asli tanpa perubahan. Hindari menurunkan *outcome* dari kolom status pasca-*outcome*.

## 8. Semantik Filtering
Seluruh filter harus diterapkan secara konsisten oleh layanan filtering bersama di backend, dengan mematuhi matriks filter per-endpoint pada `docs/10-API-contract.md` (secara khusus, filtering `is_canceled` tidak diterapkan pada analisis yang membutuhkan kedua kelas *outcome*). Setiap analisis harus mengungkapkan nilai `n` efektif setelah filter dan *missingness* spesifik variabel.

## 9. Keluaran
Hasilkan laporan kualitas data (*data quality report*, misalnya di `backend/data/reports/` dan/atau `docs/data-quality-report.md`) yang memuat:
- profil dataset aktual
- status validasi
- tabel *missingness*
- ringkasan duplikasi
- nilai tak terduga
- keputusan preprocessing
- keterbatasan yang diketahui
- *data manifest* dan *checksum*
