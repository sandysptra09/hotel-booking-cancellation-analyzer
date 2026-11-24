# 01 — Product Requirements Document (PRD)

## 1. Visi Produk
Menyediakan lingkungan interaktif yang mudah diakses untuk mengeksplorasi pola pembatalan reservasi hotel menggunakan metode statistik yang sahih.

## 2. Pengguna
Pengguna utama: mahasiswa/peneliti yang menyelesaikan proyek Probabilitas dan Statistika.  
Pengguna sekunder: dosen atau peninjau (*reviewer*) yang memeriksa proses analitik dan keluarannya.

## 3. Kebutuhan Pengguna
- Memahami dataset dan kualitasnya.
- Melihat ringkasan pemesanan dan pembatalan.
- Membandingkan proporsi pembatalan antar-kategori.
- Mengukur ketidakpastian di sekitar proporsi.
- Menguji hipotesis statistik yang dipilih.
- Memfilter catatan dan melihat pembaruan yang konsisten di seluruh modul.
- Memeriksa baris data dasar dan definisi variabel.

## 4. Kebutuhan Fungsional

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-01 | Memuat dan memvalidasi dataset CSV yang dikonfigurasi | Must |
| FR-02 | Menampilkan total catatan, jumlah pembatalan, dan tingkat pembatalan | Must |
| FR-03 | Menampilkan distribusi jenis hotel dan rincian pembatalan | Must |
| FR-04 | Menghitung probabilitas empiris keseluruhan dan bersyarat (*conditional*) | Must |
| FR-05 | Menghitung Wilson 95% *confidence interval* untuk proporsi | Must |
| FR-06 | Menjalankan *Chi-Square independence test* untuk jenis hotel dan tipe pelanggan | Must |
| FR-07 | Menjalankan perbandingan *Mann–Whitney U* untuk *lead time* menurut status pembatalan | Must |
| FR-08 | Menampilkan statistik deskriptif dan tabel frekuensi | Must |
| FR-09 | Mendukung filter bersama (*shared filters*) di seluruh tampilan analitik | Must |
| FR-10 | Menyediakan metadata dataset, ringkasan *missingness*, dan duplikasi | Must |
| FR-11 | Menyediakan pratinjau dataset terpaginasi dan dapat difilter (`Dataset Explorer`) | Must |
| FR-12 | Mengekspor ringkasan/hasil terfilter sebagai CSV | Could |

## 5. Kebutuhan Non-Fungsional
- **Ketepatan (*Correctness*):** perhitungan backend menggunakan fungsi statistik yang teruji.
- **Transparansi:** menampilkan `n`, jumlah hitungan, metode, asumsi, dan *p-value*.
- **Kebergunaan (*Usability*):** navigasi yang jelas dan label penjelas; bahasa utama UI adalah **Bahasa Indonesia** (sesuai `docs/09-UI-UX-guidelines.md`), dibangun dengan Next.js, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Lucide Icons, Zod, dan TanStack Query tanpa memindahkan komputasi statistik ke frontend.
- **Kinerja:** menghindari pemuatan seluruh dataset ke dalam browser.
- **Keandalan:** filter yang tidak valid dan data yang tidak tersedia menghasilkan pesan error yang informatif.
- **Keterpeliharaan (*Maintainability*):** frontend dan backend yang modular.
- **Aksesibilitas:** kontrol yang dapat dioperasikan dengan keyboard, label semantik, dan alternatif tabel/teks untuk grafik.
- **Reprodusibilitas:** aturan preprocessing yang tetap dan asal-usul (*provenance*) dataset yang terdokumentasi.

## 6. Metrik Produk / Indikator Penerimaan
- Seluruh lima modul dapat dirender menggunakan data dataset yang valid.
- Perubahan filter memengaruhi jumlah dan statistik secara konsisten.
- Nilai backend sesuai dengan perhitungan uji independen.
- Setiap hasil inferensial menyertakan ukuran sampel dan interpretasi.
- Tidak ada variabel *leakage* terlarang yang digunakan dalam analisis penjelas.
- Tidak ada statistik rekaan atau *placeholder* yang ditampilkan sebagai hasil nyata.

## 7. Batas Rilis MVP
MVP mencakup FR-01 hingga FR-11 (meliputi seluruh lima modul produk termasuk `Dataset Explorer`). FR-12 bersifat opsional dan tidak boleh menunda ketepatan statistik.
