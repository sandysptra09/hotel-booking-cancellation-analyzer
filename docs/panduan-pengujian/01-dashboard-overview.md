# 01 — Panduan Pengujian Dashboard Overview (`/`)

Panduan ini memandu anggota kelompok untuk menguji dan memahami halaman **Ringkasan Dashboard** (`/`) pada aplikasi **Hotel Booking Cancellation Analyzer**.

---

## 1. Tujuan Pengujian

- **Tujuan halaman:** Menyajikan ringkasan awal (*overview*) mengenai jumlah reservasi, proporsi pembatalan (`is_canceled`), distribusi status pembatalan menurut jenis hotel (`City Hotel` dan `Resort Hotel`), cakupan tanggal kedatangan, serta indikator kualitas data.
- **Route aktual:** `/`
- **Endpoint backend terintegrasi:** `GET /api/v1/overview`
- **Cakupan pengujian:** Memastikan seluruh kartu KPI, grafik batang + tooltip, tabel hotel, rentang tanggal, ringkasan anomali, filter global `FilterBar`, serta *EmptyState* tampil dan bereaksi sesuai data aktual dari backend.

---

## 2. Persiapan Pengujian

Sebelum memulai simulasi:
1. Pastikan server backend (`http://127.0.0.1:8000`) dan frontend (`http://localhost:3000`) sudah berjalan sesuai langkah pada [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md#4-menjalankan-aplikasi).
2. Buka `http://localhost:3000` pada browser; aplikasi akan langsung membuka halaman `/` (**Ringkasan Dashboard**).
3. Pastikan `FilterBar` berada pada kondisi awal (tidak ada filter aktif; badge jumlah filter aktif tidak muncul dan tombol `Atur Ulang Filter` dalam keadaan nonaktif).

---

## 3. Mengenal Komponen Dashboard

| Komponen Aktual | Lokasi & Peran pada Halaman `/` |
| :--- | :--- |
| **`AppShell`** | Kerangka navigasi utama (sidebar desktop / *Sheet* drawer mobile) dan header atas aplikasi. |
| **`FilterBar`** | Panel **Filter Populasi Analisis** di bagian atas halaman untuk menyaring populasi dataset. |
| **`PageHeader`** | Menampilkan judul **"Ringkasan Dashboard"**, deskripsi modul, dan badge ukuran sampel aktif (`Sampel: n = 119.390`). |
| **`KpiCard`** | Empat kartu metrik utama di bagian atas dashboard. |
| **`OverviewPanel`** | Panel utama yang merender 4 `KpiCard`, kartu **Distribusi Status Pembatalan Menurut Jenis Hotel** (grafik + tabel), kartu **Ringkasan Kualitas Data Aktif**, dan kartu **Modul Analisis Lanjutan**. |
| **`MethodologyNote`** | Kotak catatan metodologi di bagian bawah halaman mengenai definisi `is_canceled` dan sifat observasional data. |

---

## 4. Pengujian KPI Cards

Pada kondisi tanpa filter (`n = 119.390`), periksa **empat `KpiCard`** dari kiri ke kanan sesuai urutan aktual di layar:

| Urutan | Judul Kartu di UI | Nilai Aktual | Subjudul di UI | Cara Membaca & Sumber Data |
| :-: | :--- | :---: | :--- | :--- |
| 1 | **Total Reservasi** | `119.390` | `Cakupan: 2015-07-01 s.d. 2017-08-31` | Jumlah total baris reservasi yang memenuhi filter aktif (`total_bookings` dari `/api/v1/overview`). |
| 2 | **Reservasi Dibatalkan (1)** | `44.224` | `Outcome is_canceled = 1` | Jumlah absolut reservasi berstatus dibatalkan (`canceled_bookings`). |
| 3 | **Tidak Dibatalkan (0)** | `75.166` | `Outcome is_canceled = 0` | Jumlah absolut reservasi yang tidak dibatalkan (`not_canceled_bookings`). |
| 4 | **Tingkat Pembatalan Empiris** | `37,04%` | `44.224 / 119.390 reservasi` | Proporsi pembatalan: $\frac{\text{canceled\_bookings}}{\text{total\_bookings}} \times 100\%$ (`cancellation_rate`). |

**Yang perlu diperhatikan saat filter diubah:**
- Kartu 1–3 menampilkan **jumlah absolut** (*count*), sedangkan Kartu 4 menampilkan **rasio/proporsi** dengan penyebut `total_bookings` aktif.
- Jika Anda memilih filter `Status (is_canceled) = Dibatalkan (1)`, maka Kartu 1 dan Kartu 2 sama-sama bernilai `44.224`, Kartu 3 bernilai `0`, dan Kartu 4 menjadi `100,00%` karena seluruh populasi terfilter memang berstatus dibatalkan.

---

## 5. Pengujian Grafik Pembatalan Berdasarkan Hotel

### Langkah Pengujian
1. Gulir ke kartu **Distribusi Status Pembatalan Menurut Jenis Hotel**.
2. Amati grafik batang yang menampilkan dua batang per kategori hotel (`City Hotel` dan `Resort Hotel`): batang hijau untuk **Tidak Dibatalkan (0)** dan batang merah untuk **Dibatalkan (1)**.
3. Arahkan kursor (*hover*) ke masing-masing batang pada `City Hotel` dan `Resort Hotel`, lalu baca *tooltip* yang muncul.
4. Amati tabel ringkasan tepat di bawah grafik (`Jenis Hotel (hotel)`, `Total`, `Dibatalkan (1)`, `Tidak Dibatalkan (0)`, `Tingkat Pembatalan`).
5. Coba ubah satu filter di `FilterBar` (misalnya `Tipe Pelanggan = Transient`), lalu amati perubahan tinggi batang dan angka tabel.

### Hasil yang Diharapkan (Tanpa Filter)
- **City Hotel:** Total `79.330` | Dibatalkan `33.102` | Tidak Dibatalkan `46.228` | Tingkat Pembatalan **`41,73%`**.
- **Resort Hotel:** Total `40.060` | Dibatalkan `11.122` | Tidak Dibatalkan `28.938` | Tingkat Pembatalan **`27,76%`**.

> **Penting:** Grafik batang menampilkan **jumlah reservasi** (*count*), sedangkan **tingkat pembatalan (`%`)** ditampilkan pada kolom paling kanan tabel di bawahnya. Jangan menyamakan jumlah pembatalan absolut dengan tingkat pembatalan, karena dua hotel bisa memiliki jumlah pembatalan berbeda akibat perbedaan volume total tamu.

---

## 6. Pengujian Rentang Tanggal Kedatangan

- **Lokasi di UI:** Ditampilkan pada subjudul `KpiCard` pertama (**Total Reservasi**): `Cakupan: 2015-07-01 s.d. 2017-08-31`.
- **Makna:** Menunjukkan tanggal kedatangan (*arrival date*) paling awal dan paling akhir dari seluruh baris reservasi yang sedang tampil sesuai filter aktif.
- **Batasan & Penegasan:** Rentang tanggal ini adalah **informasi cakupan historis dataset**, **bukan** filter tanggal pada `FilterBar`. `FilterBar` tidak memiliki kontrol rentang tanggal kedatangan. Rentang ini juga tidak dapat digeneralisasi untuk kondisi industri perhotelan di luar periode Juli 2015–Agustus 2017.

---

## 7. Pengujian Ringkasan Anomali Dataset

Pada kartu **Ringkasan Kualitas Data Aktif** di sisi kanan halaman, periksa tiga indikator berikut (pada kondisi tanpa filter):

| Label di UI | Nilai Aktual | Makna Sederhana | Cara Menjelaskan saat Presentasi & Keterbatasan |
| :--- | :---: | :--- | :--- |
| **Duplikasi baris persis** | `31.994 baris` | Jumlah baris tambahan yang seluruh 32 kolomnya identik persis dengan baris lain. | Dataset tidak punya ID reservasi unik, sehingga duplikat ini bisa berupa pemesanan grup yang sah atau duplikasi pencatatan. Baris ini **dipertahankan** di dataset utama dan dievaluasi di tab Sensitivitas (`/uji-hipotesis`). |
| **Observasi adr < 0** | `1 baris` | Terdapat 1 transaksi dengan tarif harian rata-rata (*Average Daily Rate*) bernilai negatif (`-6,38`). | Kemungkinan koreksi tagihan atau anomali pencatatan. Jumlahnya hanya 1 dari 119.390 baris (`0,0008%`) dan tidak memengaruhi analisis target utama `is_canceled`. |
| **Total tamu nol** | `180 baris` | Terdapat 180 baris di mana `adults + children + babies == 0`. | Dipertahankan apa adanya pada dataset mentah agar tidak memanipulasi data secara sepihak; menjadi catatan kualitas data yang transparan. |

*(Keberadaan anomali tidak otomatis berarti baris tersebut harus dihapus dari dataset utama).*

---

## 8. Simulasi Filter Global pada Dashboard

Pada halaman `/`, **seluruh 7 parameter filter** pada `FilterBar` didukung oleh endpoint `GET /api/v1/overview`:

1. **Filter Dropdown:** Ubah `Jenis Hotel (hotel)` menjadi `City Hotel`. Amati bahwa `Total Reservasi` berubah menjadi `79.330`, `Tingkat Pembatalan Empiris` menjadi `41,73%`, dan grafik hanya menampilkan `City Hotel`.
2. **Filter `is_canceled`:** Pilih `Dibatalkan (1)`. Amati KPI berubah menjadi `44.224` (`100,00%`). *(Berbeda dari `/probabilitas` dan `/uji-hipotesis`, Dashboard **tidak** mengabaikan `is_canceled`)*.
3. **Filter `lead_time_min` / `lead_time_max`:** Klik `Atur Ulang Filter`, ketik `30` pada `Min (hari)` dan `90` pada `Maks (hari)`, lalu tekan **`Enter`** (atau klik di luar input / *blur*). Bandingkan ukuran sampel (`n`) sebelum dan sesudah filter.
4. **Reset Filter:** Klik tombol **`Atur Ulang Filter`** untuk mengembalikan seluruh KPI, grafik, dan tabel ke kondisi awal (`119.390` reservasi).

---

## 9. Simulasi *Empty State*

1. Buka halaman `/` pada kondisi awal.
2. Pada `FilterBar`, klik kolom input **Min (hari)** (`lead_time_min`) dan ketik **`999`** (nilai maksimum aktual dataset adalah `737` hari).
3. Tekan tombol **`Enter`** (atau klik di luar kotak input).
4. **Hasil yang diharapkan:** Seluruh KPI/grafik digantikan oleh komponen `EmptyState` dengan pesan **"Tidak ada data yang cocok dengan filter aktif"** dan penjelasan *"Ubah atau atur ulang filter di atas untuk menampilkan kembali hasil analisis statistik."* beserta tombol **`Atur Ulang Filter`**.
5. **Makna & Pemulihan:** Munculnya `EmptyState` **bukan berarti backend rusak**, melainkan backend mengembalikan `total_bookings: 0` karena memang tidak ada reservasi dengan `lead_time >= 999`. Klik **`Atur Ulang Filter`** untuk memulihkan dashboard.

---

## 10. Skenario Interpretasi Alternatif

- **Jika *cancellation rate* `City Hotel` (`41,73%`) lebih tinggi dari `Resort Hotel` (`27,76%`):** Jelaskan bahwa pada data historis kedua hotel tersebut, proporsi pembatalan teramati di `City Hotel` lebih tinggi sekitar 13,97 poin persentase. **Jangan** mengklaim bahwa "berada di kota menyebabkan tamu membatalkan pesanan".
- **Jika jumlah data berkurang setelah filter diterapkan:** Artinya kita sedang mengamati subpopulasi tertentu (misalnya khusus segmen `Online TA`). Bandingkan `n` pada `PageHeader` agar tidak menggeneralisasi hasil subkelompok kecil ke seluruh dataset.
- **Jika `EmptyState` muncul:** Periksa badge jumlah filter aktif di `FilterBar`; kemungkinan kombinasi filter terlalu sempit (misalnya `lead_time_min` terlalu besar atau kombinasi `hotel` + `market_segment` tanpa baris data).
- **Jika KPI tidak sesuai nilai awal (`119.390`):** Periksa apakah masih ada filter persisten yang terbawa dari halaman sebelumnya; klik `Atur Ulang Filter`.
- **Jika grafik tidak muncul:**
  - *Loading:* Terlihat teks/skeleton `LoadingState` (*"Memuat ringkasan dashboard..."*).
  - *Empty:* Terlihat pesan *"Tidak ada data yang cocok dengan filter aktif"* (`total_bookings === 0`).
  - *Masalah API / Jaringan:* Terlihat kotak merah `ErrorState` beserta tombol `"Coba Lagi"`.

---

## 11. Pertanyaan Presentasi dan Jawaban

1. **Apa fungsi halaman Dashboard Overview?**  
   Memberikan gambaran deskriptif awal mengenai volume pemesanan, proporsi pembatalan keseluruhan dan per hotel, cakupan tanggal data, serta indikator kualitas data sebelum masuk ke uji inferensial.
2. **Apa perbedaan *cancellation count* dan *cancellation rate*?**  
   *Cancellation count* adalah jumlah absolut reservasi yang dibatalkan (`44.224`), sedangkan *cancellation rate* adalah persentasenya terhadap total reservasi pada kelompok tersebut (`44.224 / 119.390 = 37,04%`).
3. **Mengapa `City Hotel` memiliki *cancellation rate* lebih tinggi daripada `Resort Hotel`?**  
   Secara empiris dalam dataset historis ini, `City Hotel` mencatat proporsi pembatalan `41,73%` dibanding `Resort Hotel` `27,76%`. Namun karena ini studi observasional, dashboard hanya mendeskripsikan perbedaan proporsi teramati, bukan membuktikan penyebabnya.
4. **Apa arti 31.994 *duplicate records* pada ringkasan kualitas data?**  
   Artinya ada 31.994 baris tambahan yang seluruh 32 nilai kolomnya identik persis dengan baris lain yang sudah tercatat.
5. **Mengapa *duplicate records* tidak langsung dihapus?**  
   Karena dataset tidak memiliki ID reservasi unik, sehingga baris identik bisa berupa pemesanan grup/rombongan yang sah. Menghapusnya otomatis berisiko menimbulkan bias seleksi; dampaknya dievaluasi terpisah di tab **Analisis Sensitivitas Duplikasi**.
6. **Apa arti `adr < 0` sebanyak 1 baris?**  
   *Average Daily Rate* (tarif rata-rata per malam) bernilai negatif pada 1 transaksi (`-6,38`), kemungkinan akibat koreksi administratif. Baris ini dipertahankan pada data mentah dan dicatat sebagai indikator kualitas data.
7. **Apakah dashboard dapat menjelaskan penyebab pembatalan?**  
   **Tidak.** Dashboard bersifat deskriptif pada data historis observasional sehingga hanya menunjukkan ringkasan kondisi dan pola proporsi, bukan hubungan sebab-akibat.

---

## 12. *Edge Cases* dan Keterbatasan

- **Filter menghasilkan $n = 0$:** Menampilkan `EmptyState` (bukan grafik kosong tanpa penjelasan).
- **Filter menghasilkan $n$ sangat kecil:** Persentase pada `Tingkat Pembatalan Empiris` bisa melonjak ekstrem (misalnya `0%` atau `100%`), sehingga harus selalu dibaca bersama ukuran sampel `n`.
- **State *Loading* & *Error*:** Jika backend belum menyala, `OverviewPanel` menampilkan `ErrorState` dengan tombol coba lagi tanpa membocorkan detail teknis server.
- **Keterbatasan observasional:** Seluruh angka di halaman `/` adalah statistik deskriptif historis (2015–2017); perbedaan antar hotel atau antar segmen tidak membuktikan kausalitas.

---

## 13. Checklist Pengujian Dashboard

| No. | Skenario | Hasil yang Diharapkan | Status | Catatan |
| :-: | :--- | :--- | :---: | :--- |
| 1 | Membuka `/` tanpa filter | Halaman tampil tanpa error; `Sampel: n = 119.390`. | `Belum Diuji` | |
| 2 | Memeriksa 4 `KpiCard` | `119.390`, `44.224`, `75.166`, dan `37,04%` tampil sesuai urutan. | `Belum Diuji` | |
| 3 | Memeriksa grafik batang & tabel hotel | `City Hotel` (`41,73%`) dan `Resort Hotel` (`27,76%`) tampil jelas. | `Belum Diuji` | |
| 4 | Mengarahkan kursor (*hover*) pada batang grafik | Tooltip tampil dengan angka jumlah reservasi yang sesuai. | `Belum Diuji` | |
| 5 | Memeriksa rentang tanggal kedatangan | Subjudul kartu Total Reservasi menampilkan `2015-07-01 s.d. 2017-08-31`. | `Belum Diuji` | |
| 6 | Memeriksa ringkasan anomali | Duplikasi `31.994 baris`, `adr < 0` `1 baris`, total tamu nol `180 baris`. | `Belum Diuji` | |
| 7 | Menguji filter (`hotel`, `is_canceled`, `lead_time_min` via Enter) | KPI dan grafik berubah sesuai filter yang diterapkan. | `Belum Diuji` | |
| 8 | Mengklik `Atur Ulang Filter` | Seluruh filter kembali kosong dan data kembali ke `119.390`. | `Belum Diuji` | |
| 9 | Mengisi `lead_time_min = 999` + Enter | `EmptyState` tampil dengan tombol `Atur Ulang Filter`. | `Belum Diuji` | |
| 10 | Memeriksa console & responsivitas | Tidak ada error JS/CORS/API yang tidak diharapkan; tampilan rapi di desktop & mobile. | `Belum Diuji` | |

---

## 14. Referensi

- [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md)
- [02 — Panduan Pengujian Analisis Probabilitas](./02-analisis-probabilitas.md)
- [07 — Panduan Pengujian Analisis Sensitivitas](./07-analisis-sensitivitas.md)
- [06 — Metodologi Statistik](../06-statistical-methodology.md)
- [10 — Kontrak API (v1.1)](../10-API-contract.md)
- [Direktori Referensi Statistik](../referensi-statistik/)
