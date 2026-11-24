# 02 — Panduan Pengujian Analisis Probabilitas (`/probabilitas`)

Panduan ini memandu anggota kelompok dalam menguji halaman **Analisis Probabilitas** (`/probabilitas`) pada aplikasi **Hotel Booking Cancellation Analyzer**, membaca estimasi probabilitas empiris keseluruhan maupun per kelompok, serta menjelaskan maknanya saat presentasi.

---

## 1. Tujuan Pengujian

- **Tujuan halaman:** Mengestimasi **probabilitas pembatalan empiris** secara keseluruhan $P(C)$ maupun bersyarat menurut kategori variabel penjelas $P(C \mid G)$, dilengkapi *Wilson Confidence Interval*.
- **Route aktual:** `/probabilitas`
- **Endpoint utama:** `GET /api/v1/probability` (dipanggil oleh *hook* `useProbabilityQuery` melalui `apiClient.getProbability()`).
- **Batasan epistemik:** Seluruh angka adalah **probabilitas empiris historis** dari data observasional (2015–2017), **bukan** prediksi pasti masa depan maupun bukti hubungan sebab-akibat.

---

## 2. Persiapan Pengujian

1. Pastikan backend (`http://127.0.0.1:8000`) dan frontend (`http://localhost:3000`) sudah berjalan sesuai [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md#4-menjalankan-aplikasi).
2. Buka halaman `/probabilitas` melalui menu **Analisis Probabilitas** di sidebar desktop atau *Sheet* drawer mobile.
3. Pastikan `FilterBar` dalam kondisi awal (tidak ada filter aktif; klik `Atur Ulang Filter` bila masih ada filter dari halaman sebelumnya).

---

## 3. Mengenal Komponen Halaman

| Komponen / Kontrol UI Aktual | Lokasi & Fungsi pada `/probabilitas` |
| :--- | :--- |
| **`AppShell` & `PageHeader`** | Kerangka navigasi dan judul halaman **"Analisis Probabilitas & Confidence Interval"** beserta badge `Sampel: n = 119.390`. |
| **`FilterBar`** | Panel filter populasi global di atas konten halaman. |
| **`IsCanceledIgnoredNotice`** | Kotak peringatan kuning yang muncul otomatis jika filter `is_canceled` sedang aktif di `FilterBar`. |
| **`ProbabilityPanel`** | Panel utama yang memuat kontrol dropdown, 3 `KpiCard`, grafik batang Recharts, tabel detail kategori, dan `MethodologyNote`. |
| **Dropdown `Variabel Pengelompokan (G)` (`group_by`)** | Pilihan: `Jenis Hotel (hotel)`, `Tipe Pelanggan (customer_type)`, `Tipe Deposit (deposit_type — Eksploratori)`, dan `Segmen Pasar (market_segment — Eksploratori)`. |
| **Dropdown `Tingkat Kepercayaan (Confidence Level)` (`confidence_level`)** | Pilihan: `90%`, `95% (Standar)`, dan `99%`. |
| **Badge `Perbandingan Eksploratori`** | Muncul otomatis di sebelah dropdown saat pengguna memilih `deposit_type` atau `market_segment`. |
| **3 `KpiCard` Ringkasan** | Menampilkan: (1) *Probabilitas Pembatalan Keseluruhan*, (2) *Wilson 95% Confidence Interval*, dan (3) *Jumlah Kategori Kelompok*. |
| **Grafik Batang & Tabel Hasil** | Grafik batang Recharts (`Probabilitas Pembatalan (%)` per kategori) dan tabel detail dengan kolom `Kategori`, `Pembilang (x)`, `Penyebut (n)`, `Probabilitas`, dan `Wilson CI (95%)`. |

---

## 4. Memahami Konsep Probabilitas Empiris

- **Probabilitas empiris** adalah proporsi kejadian yang benar-benar teramati di dalam populasi dataset yang sedang dianalisis:
  $$P(A) = \frac{\text{jumlah kejadian } A}{\text{jumlah seluruh observasi}}$$
- Dalam proyek ini, kejadian target adalah `is_canceled = 1` (reservasi dibatalkan), sedangkan `is_canceled = 0` berarti tidak dibatalkan:
  - **Probabilitas Marginal / Keseluruhan $P(C)$:** Pada dataset penuh, terdapat `44.224` reservasi dibatalkan dari `119.390` total reservasi: $\frac{44.224}{119.390} = \mathbf{37{,}04\%}$.
  - **Probabilitas Bersyarat $P(C \mid G = g)$:** Ketika analisis dikelompokkan berdasarkan variabel $G$ (misalnya `hotel`), penyebutnya berubah menjadi **jumlah observasi pada kategori $g$ saja** ($n_g$), dan pembilangnya adalah jumlah reservasi dibatalkan pada kategori $g$ ($x_g$).

---

## 5. Simulasi Pengujian Dropdown `group_by`

Pada kondisi tanpa filter (`n = 119.390`, `confidence_level = 95%`), uji seluruh **4 opsi** pada dropdown **Variabel Pengelompokan (G)**:

### 1. `Jenis Hotel (hotel)` *(Variabel Utama — Default)*
- **Langkah:** Biarkan pilihan awal atau pilih `Jenis Hotel (hotel)`.
- **Hasil aktual yang diharapkan (2 kategori):**
  - `City Hotel`: `33.102 / 79.330` = **`41,73%`** (95% CI: `41,38% – 42,07%`)
  - `Resort Hotel`: `11.122 / 40.060` = **`27,76%`** (95% CI: `27,33% – 28,20%`)
- **Catatan:** Kedua kategori memiliki sampel besar sehingga interval kepercayaan relatif sempit.

### 2. `Tipe Pelanggan (customer_type)` *(Variabel Utama)*
- **Langkah:** Pilih `Tipe Pelanggan (customer_type)`.
- **Hasil aktual yang diharapkan (4 kategori, diurutkan dari `n` terbesar):**
  - `Transient`: `36.514 / 89.613` = **`40,75%`** (95% CI: `40,43% – 41,07%`)
  - `Transient-Party`: `6.389 / 25.124` = **`25,43%`** (95% CI: `24,90% – 25,97%`)
  - `Contract`: `1.262 / 4.076` = **`30,96%`** (95% CI: `29,56% – 32,40%`)
  - `Group`: `59 / 577` = **`10,23%`** (95% CI: `8,01% – 12,97%`)

### 3. `Tipe Deposit (deposit_type — Eksploratori)`
- **Langkah:** Pilih `Tipe Deposit (deposit_type — Eksploratori)`. Pastikan badge **`Perbandingan Eksploratori`** muncul.
- **Hasil aktual yang diharapkan (3 kategori):**
  - `No Deposit`: `29.694 / 104.641` = **`28,38%`** (95% CI: `28,10% – 28,65%`)
  - `Non Refund`: `14.494 / 14.587` = **`99,36%`** (95% CI: `99,22% – 99,48%`)
  - `Refundable`: `36 / 162` = **`22,22%`** (95% CI: `16,51% – 29,23%`)
- **Catatan:** `Refundable` hanya memiliki `162` observasi sehingga intervalnya jauh lebih lebar (`~12,7` poin persentase).

### 4. `Segmen Pasar (market_segment — Eksploratori)`
- **Langkah:** Pilih `Segmen Pasar (market_segment — Eksploratori)`. Pastikan badge **`Perbandingan Eksploratori`** muncul.
- **Hasil aktual yang diharapkan (8 kategori):**
  - `Online TA`: `36,72%` (`20.739 / 56.477`), `Offline TA/TO`: `34,32%` (`8.311 / 24.219`), `Groups`: `61,06%` (`12.097 / 19.811`), `Direct`: `15,34%` (`1.934 / 12.606`), `Corporate`: `18,73%` (`992 / 5.295`), `Complementary`: `13,06%` (`97 / 743`), `Aviation`: `21,94%` (`52 / 237`), `Undefined`: **`100,00%`** (`2 / 2`, 95% CI: **`34,24% – 100,00%`**).
- **Perhatian khusus:** Kategori `Undefined` hanya memiliki `n = 2` (`2/2 = 100,00%`); lebarnya CI (`34,24% – 100,00%`) menandakan ketidakpastian yang sangat besar akibat sampel kecil.

---

## 6. Simulasi Pengujian `confidence_level`

1. Kembalikan `Variabel Pengelompokan (G)` ke `Jenis Hotel (hotel)`.
2. Ubah dropdown **Tingkat Kepercayaan (`Confidence Level`)** secara berturut-turut ke **`90%`**, **`95% (Standar)`**, dan **`99%`**.
3. **Bagian UI yang berubah:** Judul & nilai `KpiCard` kedua (`Wilson 90%/95%/99% Confidence Interval`) dan kolom kanan tabel (`Wilson CI (90%/95%/99%)`).
4. **Hasil yang diharapkan (Keseluruhan / Overall `37,04%`):**
   - `90%`: **`36,81% – 37,27%`** (`City Hotel`: `41,44% – 42,02%`)
   - `95%`: **`36,77% – 37,32%`** (`City Hotel`: `41,38% – 42,07%`)
   - `99%`: **`36,68% – 37,40%`** (`City Hotel`: `41,28% – 42,18%`)
5. **Makna:** Semakin tinggi tingkat kepercayaan, semakin **lebar** interval kepercayaannya agar lebih yakin mencakup proporsi populasi sebenarnya, namun **estimasi titik (`37,04%`) tidak berubah** karena nilai `x` dan `n` tetap sama. Untuk detail rumus Wilson CI, lihat [03 — Panduan Pengujian Confidence Interval](./03-confidence-interval.md) serta [02 — Statistik Deskriptif dan Probabilitas](../referensi-statistik/02-statistik-deskriptif-dan-probabilitas.md).

---

## 7. Cara Membaca Grafik dan Tabel

- **Grafik Batang Recharts:**
  - **Sumbu horizontal (X):** Nama kategori dari variabel `group_by` yang dipilih.
  - **Sumbu vertikal (Y):** `Probabilitas Pembatalan (%)` dengan skala tetap `0%` hingga `100%` (`0%, 20%, 40%, 60%, 80%, 100%`).
  - **Tinggi batang & Tooltip:** Menunjukkan estimasi probabilitas titik dalam persen (`%`); mengarahkan kursor (*hover*) ke batang menampilkan persentase beserta ukuran sampel kategori (`n = ...`). *(Catatan implementasi aktual: grafik batang menampilkan tinggi estimasi titik, sedangkan batas bawah–atas Wilson CI ditampilkan secara numerik pada `KpiCard` kedua dan kolom paling kanan tabel).*
- **Tabel Hasil:**
  - Memuat kolom `Kategori`, `Pembilang (x)`, `Penyebut (n)`, `Probabilitas`, dan `Wilson CI (95%)`.
  - Selalu baca kolom `Penyebut (n)` sebelum membandingkan dua kategori agar tidak tertipu oleh persentase tinggi pada kategori berukuran sangat kecil (seperti `Undefined`, $n=2$).

---

## 8. Simulasi Filter Global (`FilterBar`)

`useProbabilityQuery` memanggil `stripOutcomeFilter(filters)` sehingga perilaku filter pada `/probabilitas` adalah sebagai berikut:

| Filter di `FilterBar` | Dampak pada `/probabilitas` | Cara Menguji |
| :--- | :--- | :--- |
| `hotel`, `customer_type`, `deposit_type`, `market_segment` | **Diterapkan.** Menyaring populasi analisis dan memperbarui `n` pada `PageHeader`, `KpiCard`, grafik, dan tabel. | Pilih `hotel = City Hotel` sambil `group_by = customer_type`, amati perubahan proporsi `Transient` dkk. |
| `lead_time_min`, `lead_time_max` | **Diterapkan** setelah menekan **`Enter`** atau **`blur`** (klik luar input). | Isi `lead_time_min = 100` + Enter, amati kenaikan atau perubahan probabilitas. |
| **`is_canceled`** | **TIDAK diterapkan (diabaikan).** UI menampilkan kotak **`IsCanceledIgnoredNotice`** (*"Filter `is_canceled` Dinonaktifkan pada Modul Ini"*). | Pilih `Status (is_canceled) = Dibatalkan (1)` pada `FilterBar`; amati kotak peringatan muncul dan `n` tetap `119.390` karena metode ini membutuhkan kedua kelompok (`0` dan `1`) agar probabilitas pembatalan tetap valid. |
| **`Atur Ulang Filter`** | Menghapus seluruh filter aktif dan menghilangkan `IsCanceledIgnoredNotice`. | Klik `Atur Ulang Filter` dan pastikan data kembali ke `n = 119.390`. |

---

## 9. Skenario Interpretasi

- **Kelompok berprobabilitas lebih tinggi vs lebih rendah:** Pada `hotel`, `City Hotel` (`41,73%`) memiliki proporsi pembatalan historis lebih tinggi dibanding `Resort Hotel` (`27,76%`).
- **Probabilitas lebih tinggi $\ne$ jumlah absolut lebih besar:** Pada `deposit_type`, `Non Refund` memiliki probabilitas `99,36%` (`14.494` dibatalkan), jauh lebih tinggi daripada `No Deposit` (`28,38%`), tetapi **jumlah absolut** reservasi dibatalkan pada `No Deposit` justru lebih besar (`29.694` reservasi) karena volumenya sangat besar (`n = 104.641`).
- **Estimasi serupa atau ukuran sampel berbeda:** Bandingkan lebar `Wilson CI` antara `Online TA` (`n = 56.477`, lebar CI `0,80` poin persentase) dengan `Aviation` (`n = 237`, lebar CI `10,49` poin persentase) — sampel besar menghasilkan estimasi lebih presisi.
- **Larangan klaim kausal:** Perbedaan probabilitas antar kategori dalam data observasional **tidak membuktikan** bahwa kategori tersebut *menyebabkan* tamu membatalkan pesanan.

---

## 10. Skenario Alternatif dan *Edge Cases*

- **Mengganti `group_by`:** Grafik, jumlah kategori pada `KpiCard` ketiga, dan isi tabel berubah, tetapi `Probabilitas Pembatalan Keseluruhan` (`37,04%`) tetap sama selama `FilterBar` tidak berubah.
- **Mengubah `confidence_level`:** Hanya batas bawah dan atas `Wilson CI` yang berubah; estimasi titik tetap konstan.
- **Filter dengan sampel sangat kecil atau kosong ($n = 0$):** Jika kombinasi filter menghasilkan `lead_time_min = 999` (+ Enter), panel menampilkan **`EmptyState`** dengan tombol `Atur Ulang Filter`.
- **Filter `is_canceled` aktif:** Munculnya `IsCanceledIgnoredNotice` dengan `n` yang tidak berubah adalah **perilaku normal yang disengaja**, bukan bug.
- **State *Loading* & *Error*:** Saat memuat data tampil `LoadingState`; jika koneksi backend gagal tampil `ErrorState` dengan tombol coba lagi. *(Catatan: skenario backend mati belum diuji langsung dalam sesi browser sebelumnya).*

---

## 11. Pertanyaan Presentasi dan Jawaban

1. **Apa yang dimaksud probabilitas pembatalan empiris?**  
   Proporsi reservasi yang benar-benar dibatalkan (`is_canceled = 1`) dibagi total reservasi valid dalam dataset atau subkelompok yang sedang diamati.
2. **Mengapa analisis dikelompokkan berdasarkan `hotel`, `customer_type`, `deposit_type`, dan `market_segment`?**  
   Untuk membandingkan tingkat pembatalan antar segmen operasional secara terstruktur, dengan memisahkan variabel utama penelitian (`hotel`, `customer_type`) dari variabel eksploratif (`deposit_type`, `market_segment`).
3. **Mengapa probabilitas tinggi tidak selalu berarti jumlah pembatalan paling banyak?**  
   Karena probabilitas adalah rasio (`x / n`), bukan jumlah absolut (`x`). Contohnya, `Undefined` (`2/2 = 100%`) atau `Non Refund` (`99,36%`, `14.494` kasus) punya probabilitas lebih tinggi dibanding `No Deposit` (`28,38%`), padahal `No Deposit` menyumbang `29.694` pembatalan.
4. **Mengapa *Confidence Interval* ditampilkan?**  
   Untuk menunjukkan rentang ketidakpastian estimasi proporsi akibat variasi dan ukuran sampel, bukan hanya satu angka titik.
5. **Apa arti *Confidence Level* 95%?**  
   Prosedur konstruksi interval kepercayaan 95% (metode Wilson) menghasilkan rentang estimasi yang wajar bagi proporsi populasi sebenarnya pada tingkat keyakinan 95% — bukan peluang 95% bahwa satu tamu berikutnya akan batal.
6. **Apakah hasil ini membuktikan suatu kategori menyebabkan pembatalan?**  
   **Tidak.** Data berasal dari studi observasional historis sehingga hanya menunjukkan perbedaan proporsi atau asosiasi, bukan hubungan sebab-akibat.
7. **Mengapa filter `is_canceled` tidak diterapkan di halaman ini?**  
   Karena menghitung probabilitas pembatalan memerlukan kedua kelompok outcome (`is_canceled = 0` dan `1`). Jika salah satu disaring keluar, penyebut menjadi bias (`0%` atau `100%` artifisial).

---

## 12. Keterbatasan Analisis

- Dataset bersifat observasional historis (2015–2017) sehingga tidak dapat digunakan untuk inferensi kausal.
- Kategori berjumlah sampel kecil (seperti `Undefined`, $n = 2$, atau `Refundable`, $n = 162$) menghasilkan estimasi yang kurang presisi dengan interval sangat lebar.
- Analisis utama masih menyertakan `31.994` baris duplikat persis (evaluasi dampaknya tersedia pada tab Sensitivitas di `/uji-hipotesis`).
- Halaman `/probabilitas` hanya memanggil `GET /api/v1/probability` (yang sudah mencakup Wilson CI keseluruhan dan per grup); endpoint `GET /api/v1/confidence-interval` tidak dipanggil terpisah oleh UI.

---

## 13. Checklist Pengujian Analisis Probabilitas

| ID | Skenario | Langkah / Hasil yang Diharapkan | Status |
| :-: | :--- | :--- | :---: |
| `PROB-01` | Buka halaman `/probabilitas` | Halaman terbuka tanpa error; `PageHeader` tampil dengan `Sampel: n = 119.390`. | `Belum Diuji` |
| `PROB-02` | Verifikasi data awal (`hotel`, `95%`) | Overall `37,04%`, `City Hotel` `41,73%`, `Resort Hotel` `27,76%`. | `Belum Diuji` |
| `PROB-03` | Uji `group_by = hotel` | Grafik & tabel menampilkan 2 kategori (`City Hotel`, `Resort Hotel`). | `Belum Diuji` |
| `PROB-04` | Uji `group_by = customer_type` | Grafik & tabel menampilkan 4 kategori (`Transient`, `Transient-Party`, `Contract`, `Group`). | `Belum Diuji` |
| `PROB-05` | Uji `group_by = deposit_type` | Badge `Perbandingan Eksploratori` muncul; 3 kategori (`No Deposit`, `Non Refund`, `Refundable`). | `Belum Diuji` |
| `PROB-06` | Uji `group_by = market_segment` | Badge `Perbandingan Eksploratori` muncul; 8 kategori termasuk `Undefined` (`2/2 = 100,00%`). | `Belum Diuji` |
| `PROB-07` | Uji `confidence_level = 90%` | Interval menyempit (`36,81% – 37,27%` overall); estimasi titik tetap `37,04%`. | `Belum Diuji` |
| `PROB-08` | Uji `confidence_level = 95%` | Interval standar (`36,77% – 37,32%` overall). | `Belum Diuji` |
| `PROB-09` | Uji `confidence_level = 99%` | Interval melebar (`36,68% – 37,40%` overall); estimasi titik tetap `37,04%`. | `Belum Diuji` |
| `PROB-10` | Periksa grafik & tooltip | Grafik batang Recharts menampilkan `%` & tooltip menunjukkan `n` per kategori. | `Belum Diuji` |
| `PROB-11` | Periksa tabel hasil | Kolom `Kategori`, `Pembilang (x)`, `Penyebut (n)`, `Probabilitas`, dan `Wilson CI` lengkap. | `Belum Diuji` |
| `PROB-12` | Uji filter global (mis. `hotel = City Hotel` atau `lead_time_min = 100` + Enter) | `n` dan proporsi diperbarui sesuai populasi terfilter. | `Belum Diuji` |
| `PROB-13` | Uji filter `is_canceled = 1` | `IsCanceledIgnoredNotice` tampil; `n` tetap tidak tersaring oleh `is_canceled`. | `Belum Diuji` |
| `PROB-14` | Klik `Atur Ulang Filter` | Seluruh filter & `IsCanceledIgnoredNotice` hilang; `n` kembali ke `119.390`. | `Belum Diuji` |
| `PROB-15` | Uji *EmptyState* (`lead_time_min = 999` + Enter) | `EmptyState` tampil dengan tombol `Atur Ulang Filter`. | `Belum Diuji` |

---

## 14. Referensi

- [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md)
- [03 — Panduan Pengujian Confidence Interval](./03-confidence-interval.md)
- [06 — Metodologi Statistik](../06-statistical-methodology.md)
- [10 — Kontrak API (v1.1)](../10-API-contract.md)
- [02 — Statistik Deskriptif dan Probabilitas (Referensi Statistik)](../referensi-statistik/02-statistik-deskriptif-dan-probabilitas.md)
