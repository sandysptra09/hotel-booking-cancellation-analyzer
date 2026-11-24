# 03 — Desain Penelitian

## 1. Judul Penelitian
*Analisis Statistik terhadap Pola Pembatalan Reservasi Hotel Berdasarkan Karakteristik Pemesanan Menggunakan Hotel Booking Demand Dataset.*

## 2. Desain
Analisis kuantitatif, observasional, dan *cross-sectional* terhadap catatan pemesanan historis. Proyek ini menggunakan data sekunder dan tidak memanipulasi kondisi pemesanan.

## 3. Populasi dan Unit
Dataset yang tersedia memuat catatan pemesanan hotel dalam koleksi sumber. Unit analisis adalah satu baris pemesanan. Jangan mendeskripsikan dataset sebagai sampel acak dari seluruh hotel atau seluruh pemesanan hotel global kecuali sumber mendukung klaim tersebut.

## 4. Definisi Outcome
`is_canceled`:
- `1` = pemesanan dibatalkan
- `0` = pemesanan tidak dibatalkan

*No-show* tidak otomatis setara dengan pembatalan (*cancellation*). Ikuti definisi target dataset.

## 5. Pertanyaan Penelitian dan Hipotesis

### RQ1 — Probabilitas pembatalan empiris
Mengestimasi proporsi pembatalan keseluruhan beserta Wilson 95% *confidence interval*-nya. Juga menghitung proporsi bersyarat (*conditional proportion*) menurut jenis hotel.

Ini merupakan estimasi, bukan uji hipotesis nol.

### RQ2 — Jenis hotel dan pembatalan
- H0: Jenis hotel dan status pembatalan saling independen.
- H1: Jenis hotel dan status pembatalan berasosiasi.

### RQ3 — Tipe pelanggan dan pembatalan
- H0: Tipe pelanggan dan status pembatalan saling independen.
- H1: Tipe pelanggan dan status pembatalan berasosiasi.

### RQ4 — *Lead time* dan status pembatalan
- H0: Distribusi *lead time* sama antara pemesanan yang dibatalkan dan yang tidak dibatalkan.
- H1: Distribusi *lead time* berbeda antara kedua kelompok.

Gunakan *two-sided Mann–Whitney U test* kecuali alternatif lain didokumentasikan beserta justifikasinya.

## 6. Perbandingan Eksploratori
Tipe deposit dan segmen pasar dapat dibandingkan menggunakan jumlah hitungan, proporsi, dan *confidence interval*. Perlakukan perbandingan ini sebagai eksploratori kecuali secara eksplisit dimasukkan ke rencana uji inferensial. Jika beberapa uji inferensial ditambahkan, pertimbangkan penyesuaian Holm dan ungkapkan secara terbuka.

## 7. Variabel
Utama:
- `is_canceled`
- `hotel`
- `customer_type`
- `lead_time`

Sekunder:
- `deposit_type`
- `market_segment`
- `is_repeated_guest`
- `previous_cancellations`
- `total_of_special_requests`
- `adr`

Jangan gunakan `reservation_status` atau `reservation_status_date` sebagai variabel penjelas karena keduanya secara langsung mengkodekan atau mengikuti *outcome*.

## 8. Batas Signifikansi Statistik
Gunakan \(\alpha = 0.05\). Laporkan *p-value* eksak jika memungkinkan. *P-value* bukanlah probabilitas bahwa H0 benar.

## 9. Keterbatasan
- Dataset historis; pola mungkin tidak dapat digeneralisasi ke kondisi operasional saat ini.
- Asosiasi observasional tidak membuktikan hubungan sebab-akibat.
- Beberapa kategori mungkin jarang dan menyebabkan *expected cell counts* rendah.
- Mekanisme pengumpulan dan pengambilan sampel dataset membatasi validitas eksternal.
- *Missing values* dan pilihan preprocessing dapat memengaruhi hasil.
