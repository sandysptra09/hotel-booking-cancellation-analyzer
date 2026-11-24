# 11 — Strategi Pengujian

## 1. Tujuan Pengujian
Memvalidasi penanganan data, ketepatan statistik, kontrak API, konsistensi filter, dan perilaku yang terlihat oleh pengguna.

## 2. Unit Test Backend
- CSV hilang / format rusak (*malformed*) / kolom wajib tidak ada
- validasi target biner
- perhitungan jumlah *missing-value*
- perhitungan jumlah duplikasi tanpa penghapusan otomatis
- kombinasi filter dan nilai tidak valid
- probabilitas empiris dengan fixture yang dihitung manual
- Wilson interval terhadap referensi tepercaya
- statistik chi-square, `df`, dan *p-value* terhadap tabel kontingensi yang diketahui
- peringatan *expected-frequency*
- Cramér's V
- Mann–Whitney U terhadap sampel yang diketahui
- kelompok kosong/tidak mencukupi dan *ties*
- batas paginasi

Gunakan fixture sintetis kecil yang deterministik dengan hasil harapan yang diketahui secara independen. Jangan pernah hanya mengandalkan seluruh dataset nyata untuk unit test.

## 3. Integration Test API
- kode status endpoint
- validasi skema respons
- validasi query (termasuk penolakan `is_canceled` dengan HTTP 400 pada endpoint perbandingan *outcome*)
- penerapan filter yang konsisten
- perilaku hasil kosong
- error ketidakcukupan statistik (*statistical insufficiency*)
- tidak ada kebocoran *stack trace*

## 4. Pengujian Frontend
- navigasi antar seluruh modul
- validasi skema Zod serta state *loading*, *error*, dan *empty* TanStack Query
- interaksi filter, *reset*, dan memastikan `is_canceled` tidak dikirim ke endpoint perbandingan *outcome*
- aksesibilitas komponen shadcn/ui, rendering grafik/tabel (Recharts, Lucide Icons)
- tata letak responsif
- nama aksesibel (*accessible names*), penggunaan keyboard, dan konsistensi salinan UI Bahasa Indonesia

## 5. Pemeriksaan End-to-End
Gunakan Playwright jika tersedia:
1. Buka dashboard.
2. Konfirmasikan nilai KPI termuat.
3. Terapkan filter hotel.
4. Konfirmasikan nilai modul diperbarui.
5. Buka halaman probabilitas dan uji hipotesis.
6. Konfirmasikan ukuran sampel dan hasil terlihat.
7. Buka Dataset Explorer dan lakukan paginasi.

## 6. Validasi Statistik Manual
Untuk fixture kecil terpilih, hitung hasil secara independen (perhitungan manual atau skrip terpisah yang tepercaya) dan bandingkan dengan keluaran API. Catat bukti validasi pada laporan fase.

## 7. Gerbang Rilis (*Release Gate*)
Jangan menyatakan proyek selesai selama:
- uji statistik masih gagal
- ukuran sampel tidak ada
- filter menghasilkan populasi yang tidak konsisten
- kolom *leakage* digunakan sebagai prediktor
- UI menampilkan nilai *placeholder* sebagai analisis nyata
- error kritis disembunyikan
