# 00 — Gambaran Umum Proyek

## 1. Identitas
**Nama produk:** Hotel Booking Cancellation Analyzer  
**Judul akademik:** *Analisis Statistik terhadap Pola Pembatalan Reservasi Hotel Berdasarkan Karakteristik Pemesanan Menggunakan Hotel Booking Demand Dataset*  
**Deskripsi singkat:** Analisis Statistik Interaktif terhadap Pola Pembatalan Reservasi Hotel.

## 2. Latar Belakang
Catatan reservasi hotel memuat informasi mengenai *lead time* pemesanan (waktu tunggu pemesanan), jenis hotel, tipe pelanggan, kebijakan deposit, segmen pasar, dan permintaan khusus. Variabel-variabel ini dapat dieksplorasi secara statistik untuk memahami bagaimana hasil pembatalan terdistribusi dan berasosiasi dengan karakteristik pemesanan.

Proyek ini mengubah dataset publik sekunder menjadi alat pembelajaran dan analisis interaktif untuk mata kuliah Probabilitas dan Statistika. Aplikasi ini merupakan aplikasi analitik, bukan sistem reservasi hotel operasional.

## 3. Tujuan Utama
Mengembangkan aplikasi web yang melakukan analisis statistik deskriptif dan inferensial secara transparan dan reprodusibel terhadap pembatalan reservasi hotel.

## 4. Kerangka Penelitian
- Pendekatan: kuantitatif
- Data: data sekunder dari Hotel Booking Demand dataset
- Unit analisis: satu baris catatan reservasi
- Variabel hasil (*outcome*): `is_canceled`
- Kelompok perbandingan utama: jenis hotel, tipe pelanggan, dan status pembatalan
- Batas signifikansi: \(\alpha = 0.05\)
- Interpretasi: asosiasi dan perbedaan distribusi, bukan kausalitas (sebab-akibat)

## 5. Pertanyaan Penelitian Inti
1. Berapakah probabilitas pembatalan empiris secara keseluruhan, dan bagaimana variasinya menurut jenis hotel?
2. Apakah jenis hotel berasosiasi secara statistik dengan status pembatalan?
3. Apakah tipe pelanggan berasosiasi secara statistik dengan status pembatalan?
4. Apakah distribusi *lead time* berbeda antara reservasi yang dibatalkan dan yang tidak dibatalkan?
5. Bagaimana proporsi pembatalan bervariasi di berbagai tipe deposit dan segmen pasar? (Eksploratori)

## 6. Modul Produk
1. Dashboard Overview
2. Probability Analysis
3. Hypothesis Testing
4. Lead Time Analysis
5. Dataset Explorer

## 7. Pengecualian MVP
- Machine learning dan *predictive scoring*
- Regresi logistik
- Akun pengguna dan peran (*roles*)
- Persistensi database
- Integrasi langsung hotel atau OTA
- Alur kerja pembuatan atau pembatalan reservasi
- Inferensi kausal
- Generator laporan formal BAB I–V

## 8. Definisi Keberhasilan
Pengguna dapat memuat dataset yang terverifikasi, memfilter catatan, memeriksa kualitas data, melihat ringkasan deskriptif, menghitung probabilitas dan *confidence interval*, menjalankan uji hipotesis yang dipilih, serta memahami hasil beserta ukuran sampel dan penjelasan yang transparan.
