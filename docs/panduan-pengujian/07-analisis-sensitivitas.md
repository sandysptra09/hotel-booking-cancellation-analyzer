# 07 — Panduan Pengujian Analisis Sensitivitas (`/uji-hipotesis`)

Panduan ini menjelaskan cara menguji tab **Analisis Sensitivitas Duplikasi** pada halaman `/uji-hipotesis` aplikasi **Hotel Booking Cancellation Analyzer**, membaca perbandingan dataset utama vs dataset terdeduplikasi sementara, serta memahami implikasi metodologisnya saat presentasi.

---

## 1. Tujuan Pengujian

- **Tujuan fitur:** Mengevaluasi seberapa sensitif temuan statistik proyek ketika `31.994` baris duplikat persis (*exact duplicates*) dikeluarkan sementara, dibandingkan dengan dataset utama (`119.390` baris).
- **Pertanyaan yang dijawab:** Apakah proporsi pembatalan dan ukuran efek (*Cramér's V* serta *Rank-Biserial r*) berubah secara berarti apabila duplikasi persis dihapus sementara?
- **Route & Tab aktual:** Halaman **`/uji-hipotesis`**, pada tab kedua **`Analisis Sensitivitas Duplikasi`**.
- **Endpoint backend:** `GET /api/v1/sensitivity/duplicates` (dipanggil oleh *hook* `useDuplicateSensitivityQuery` melalui `apiClient.getDuplicateSensitivity()`).

---

## 2. Persiapan Pengujian

1. Pastikan server backend (`http://127.0.0.1:8000`) dan frontend (`http://localhost:3000`) sudah berjalan sesuai [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md#4-menjalankan-aplikasi).
2. Buka halaman **`/uji-hipotesis`** melalui menu **Uji Hipotesis** di sidebar.
3. Klik tab kedua **`Analisis Sensitivitas Duplikasi`**.

---

## 3. Mengenal Komponen Halaman

| Komponen / Elemen UI Aktual | Peran pada Tab Sensitivitas |
| :--- | :--- |
| **`AppShell` & `PageHeader`** | Kerangka navigasi dan judul **"Uji Hipotesis & Analisis Sensitivitas"**. *(Catatan: badge `Sampel: n = ...` pada `PageHeader` mengikuti `useChiSquareQuery`, bukan `SensitivityPanel`)*. |
| **`FilterBar`** | Panel filter populasi global di bagian atas halaman (**tidak memengaruhi** `SensitivityPanel`). |
| **`TabsList`** | Navigasi antara tab `Uji Independensi Chi-Square` dan **`Analisis Sensitivitas Duplikasi`**. |
| **`SensitivityPanel`** | Panel utama yang merender kotak peringatan kuning (**`Peringatan Metodologis: Asumsi Independensi Observasi`**) dan kartu **`Perbandingan Dataset Utama vs Tanpa Duplikat Persis Sementara`** beserta tabel 4 metrik perbandingan. |

---

## 4. Konsep Analisis Sensitivitas Duplikasi

- **Apa itu *exact duplicate*?** Baris observasi yang seluruh 32 nilai kolomnya identik persis dengan baris lain yang muncul sebelumnya (`df.duplicated(keep="first")`).
- **Mengapa dataset utama tetap mempertahankannya?** Karena `hotel_bookings.csv` **tidak memiliki ID reservasi unik** (*unique booking ID*). Baris identik bisa berupa pemesanan grup/rombongan yang sah (misalnya beberapa kamar dipesan sekaligus oleh agen dan tanggal yang sama), bukan semata-mata kesalahan sistem.
- **Mengapa digunakan sebagai *sensitivity analysis*?** Menghapus seluruh duplikat secara permanen berisiko memicu *selection bias* jika ternyata itu transaksi grup yang sah. Oleh karena itu, backend ([sensitivity.py](../../backend/app/services/sensitivity.py)) membuat salinan sementara terdeduplikasi di memori tanpa mengubah CSV mentah, lalu membandingkan hasilnya dengan dataset utama.

---

## 5. Simulasi Membuka Panel Sensitivitas

1. Buka `http://localhost:3000/uji-hipotesis`.
2. Pada bar tab di bawah `FilterBar`, temukan tab **`Analisis Sensitivitas Duplikasi`**.
3. Klik tab tersebut dan tunggu `LoadingState` (*"Memuat perbandingan sensitivitas duplikasi..."*) selesai.
4. Amati kotak peringatan **`Peringatan Metodologis: Asumsi Independensi Observasi`** di bagian atas panel.
5. Periksa subjudul kartu **`Perbandingan Dataset Utama vs Tanpa Duplikat Persis Sementara`**:
   `Baris asli: 119.390 | Duplikat persis tambahan: 31.994 | Baris terdeduplikasi sementara: 87.396`.
6. Baca tabel 4 kolom (`Metrik Statistik`, `Dataset Utama (n = 119.390)`, `Tanpa Duplikat Sementara (n = 87.396)`, `Selisih`).

---

## 6. Memahami Perbandingan Dataset

| Kondisi | Jumlah Baris | Persentase dari Total Awal | *Cancellation Rate* |
| :--- | :---: | :---: | :---: |
| **Dataset Asli (*Full Dataset*)** | `119.390` | `100,00%` | **`37,04%`** (`44.224 / 119.390`) |
| **Dataset Terdeduplikasi Sementara** | `87.396` | `73,20%` | **`27,49%`** (`24.025 / 87.396`) |
| **Duplikat Persis Tambahan** | `31.994` | `26,80%` | — |

- Penurunan *cancellation rate* dari `37,04%` menjadi `27,49%` (selisih **`9,55%`** atau `9,55` poin persentase) menunjukkan bahwa proporsi baris yang teridentifikasi sebagai duplikat persis banyak berasal dari kelas `is_canceled = 1` (`20.199` dari `31.994` baris duplikat tambahan).
- Hal ini menggambarkan perubahan komposisi proporsi antar dua versi dataset, bukan bukti bahwa angka `27,49%` pasti "lebih benar" daripada `37,04%`.

---

## 7. Memahami Dampak pada Hasil Statistik

Tabel pada `SensitivityPanel` membandingkan 4 metrik utama beserta selisihnya ($\Delta = \text{Dataset Utama} - \text{Tanpa Duplikat Sementara}$):

| Metrik Statistik | Dataset Utama (`n = 119.390`) | Tanpa Duplikat Sementara (`n = 87.396`) | Selisih ($\Delta$) |
| :--- | :---: | :---: | :---: |
| **Probabilitas Pembatalan Keseluruhan** | **`37,04%`** | **`27,49%`** | **`9,55%`** |
| **Chi-Square `hotel` (Cramér's V)** | **`0,1365`** | **`0,0716`** | **`0,0649`** |
| **Chi-Square `customer_type` (Cramér's V)** | **`0,1364`** | **`0,1271`** | **`0,0094`** |
| **Mann–Whitney U `lead_time` (Rank-Biserial r)** | **`0,3785`** | **`0,2926`** | **`0,0859`** |

**Cara membaca dampak perubahan:**
- **Cramér's V `hotel` (`0,1365` $\to$ `0,0716`):** Kekuatan asosiasi jenis hotel dengan pembatalan turun hampir separuhnya setelah deduplikasi sementara, menandakan duplikat cukup terkonsentrasi pada salah satu hotel (`City Hotel`).
- **Cramér's V `customer_type` (`0,1364` $\to$ `0,1271`):** Relatif paling stabil (`selisih 0,0094`).
- **Rank-Biserial `lead_time` (`0,3785` $\to$ `0,2926`):** Arah positif konsisten (pembatalan tetap berperingkat `lead_time` lebih tinggi), tetapi besar efeknya berkurang.
- *(Catatan UI: `SensitivityPanel` hanya menampilkan proporsi dan ukuran efek; UI tidak menampilkan perbandingan kolom p-value pada tabel ini).*

---

## 8. Perilaku Filter Global (`FilterBar`)

Pada halaman `/uji-hipotesis`, **kedua tab memiliki perilaku filter yang berbeda**:
- Tab 1 (`ChiSquarePanel`) mengikuti filter `FilterBar` (kecuali `is_canceled`).
- Tab 2 (`SensitivityPanel`) memanggil `GET /api/v1/sensitivity/duplicates` **tanpa parameter filter sama sekali**.
- **Cara memverifikasi:** Saat berada di tab **Analisis Sensitivitas Duplikasi**, ubah `Jenis Hotel` di `FilterBar` menjadi `Resort Hotel` atau isi `lead_time_min = 100` (+ Enter). Amati bahwa angka `119.390` vs `87.396` dan keempat metrik di tabel `SensitivityPanel` **tidak berubah** (ini adalah perilaku desain yang disengaja).

---

## 9. Skenario Interpretasi

- **Dataset asli menunjukkan asosiasi lebih kuat daripada dataset terdeduplikasi:** Artinya sebagian besar kekuatan asosiasi (terutama pada `hotel`) dipengaruhi oleh keberadaan baris-baris identik; temuan utama tetap dilaporkan, namun dengan catatan kehati-hatian.
- **Efek duplikasi berbeda antarvariabel:** `hotel` sangat sensitif (`0,1365` $\to$ `0,0716`), sedangkan `customer_type` relatif stabil (`0,1364` $\to$ `0,1271`).
- **Transparansi presentasi:** Sampaikan kedua angka secara berdampingan (*"Pada dataset penuh 37,04% dengan Cramér's V hotel 0,1365; pada uji sensitivitas tanpa duplikat menjadi 27,49% dengan Cramér's V 0,0716, namun arah temuan tetap konsisten"*). Jangan mengklaim bahwa salah satu versi pasti salah atau duplikasi menyebabkan pembatalan.

---

## 10. *Edge Cases* dan Keterbatasan

- **Tidak terpengaruh `FilterBar`:** Penguji tidak dapat melakukan analisis sensitivitas hanya untuk satu subkelompok filter melalui UI saat ini.
- **Ketiadaan ID unik:** Tidak ada cara otomatis memisahkan duplikat teknis vs pemesanan grup sah.
- **State *Loading* & *Error*:** Menampilkan `LoadingState` saat memuat dan `ErrorState` dengan tombol `Coba Lagi` jika endpoint `/api/v1/sensitivity/duplicates` gagal *(skenario backend mati belum diuji langsung di sesi browser sebelumnya)*.

---

## 11. Pertanyaan Presentasi dan Jawaban

1. **Apa tujuan analisis sensitivitas duplikasi?**  
   Menguji ketahanan (*robustness*) hasil statistik proyek apabila `31.994` baris duplikat persis dikeluarkan sementara, tanpa mengubah dataset utama.
2. **Apa itu *exact duplicate*?**  
   Baris yang seluruh 32 nilai kolomnya identik persis dengan baris lain di dataset.
3. **Mengapa duplikasi tidak dihapus dari dataset utama?**  
   Karena dataset tidak memiliki ID reservasi unik, sehingga baris identik bisa merupakan pemesanan rombongan/grup yang sah. Menghapusnya otomatis berisiko menimbulkan *selection bias*.
4. **Mengapa proporsi pembatalan turun dari `37,04%` menjadi `27,49%` setelah deduplikasi?**  
   Karena sebagian besar baris duplikat tambahan (`20.199` dari `31.994`) berstatus dibatalkan (`is_canceled = 1`), sehingga pengeluarannya mengubah komposisi proporsi pembatalan.
5. **Mengapa *Cramér's V* `hotel` berubah paling besar (`0,1365` $\to$ `0,0716`)?**  
   Karena kelompok baris identik tersebut banyak terkonsentrasi pada salah satu jenis hotel (`City Hotel`).
6. **Mengapa *rank-biserial* `lead_time` berubah dari `0,3785` menjadi `0,2926`?**  
   Karena bobot peringkat dari baris-baris identik dengan `lead_time` panjang pada kelas dibatalkan berkurang saat dideduplikasi, meski arah hubungannya tetap positif.
7. **Apakah hasil ini membuktikan bahwa seluruh duplikasi adalah kesalahan pencatatan?**  
   **Tidak.** Hasil ini hanya menunjukkan sensitivitas angka terhadap keputusan penanganan duplikasi; asal-usul duplikasi (kesalahan teknis vs booking grup) tidak dapat dipastikan tanpa ID unik.
8. **Kesimpulan apa yang paling tepat diambil dari analisis ini?**  
   Arah temuan proyek (asosiasi `hotel`, `customer_type`, dan `lead_time` terhadap `is_canceled`) tetap konsisten pada kedua versi data, namun besarnya ukuran efek sensitif terhadap retensi baris duplikat sehingga kedua versi perlu dilaporkan secara transparan.

---

## 12. Keterbatasan Analisis

- *Exact duplicate* secara teknis belum tentu merupakan *data error*.
- Deduplikasi mengubah ukuran (`119.390` $\to$ `87.396`) dan komposisi dataset.
- Analisis sensitivitas **tidak menggantikan** analisis utama.
- Seluruh interpretasi tetap bersifat observasional dan non-kausal.

---

## 13. Checklist Pengujian Analisis Sensitivitas

| ID | Skenario | Langkah / Hasil yang Diharapkan | Status |
| :-: | :--- | :--- | :---: |
| `SEN-01` | Buka `/uji-hipotesis` | Halaman terbuka tanpa error. | `Belum Diuji` |
| `SEN-02` | Pilih tab `Analisis Sensitivitas Duplikasi` | Tab berpindah ke `SensitivityPanel` dan memuat `GET /api/v1/sensitivity/duplicates`. | `Belum Diuji` |
| `SEN-03` | Cek kotak peringatan metodologis | Peringatan `Peringatan Metodologis: Asumsi Independensi Observasi` tampil jelas. | `Belum Diuji` |
| `SEN-04` | Cek jumlah baris dataset asli | Subjudul & header kolom menampilkan `119.390` baris. | `Belum Diuji` |
| `SEN-05` | Cek jumlah baris terdeduplikasi | Subjudul & header kolom menampilkan `87.396` baris. | `Belum Diuji` |
| `SEN-06` | Cek jumlah *exact duplicate* tambahan | Subjudul menampilkan `Duplikat persis tambahan: 31.994`. | `Belum Diuji` |
| `SEN-07` | Cek persentase pembatalan asli | Baris pertama kolom Dataset Utama menampilkan `37,04%`. | `Belum Diuji` |
| `SEN-08` | Cek persentase pembatalan terdeduplikasi | Baris pertama kolom Tanpa Duplikat Sementara menampilkan `27,49%` (selisih `9,55%`). | `Belum Diuji` |
| `SEN-09` | Cek *Cramér's V* `hotel` | `0,1365` vs `0,0716` (selisih `0,0649`). | `Belum Diuji` |
| `SEN-10` | Cek *Cramér's V* `customer_type` | `0,1364` vs `0,1271` (selisih `0,0094`). | `Belum Diuji` |
| `SEN-11` | Cek *Rank-Biserial* Mann–Whitney | `0,3785` vs `0,2926` (selisih `0,0859`). | `Belum Diuji` |
| `SEN-12` | Ubah filter di `FilterBar` (mis. `hotel = Resort Hotel`) | Angka pada `SensitivityPanel` **tidak berubah**. | `Belum Diuji` |
| `SEN-13` | Cek `LoadingState` & `ErrorState` | `LoadingState` tampil saat memuat; `ErrorState` siap menangani kegagalan API. | `Belum Diuji` |
| `SEN-14` | Cek console & responsivitas | Tidak ada error JS/CORS tak terduga; tabel terbaca di desktop & mobile. | `Belum Diuji` |

---

## 14. Referensi

- [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md)
- [04 — Panduan Pengujian Uji Hipotesis](./04-uji-hipotesis.md)
- [06 — Panduan Pengujian Eksplorasi Dataset](./06-eksplorasi-dataset.md)
- [06 — Metodologi Statistik](../06-statistical-methodology.md)
- [10 — Kontrak API (v1.1)](../10-API-contract.md)
- [05 — Sensitivitas Duplikasi dan Arsitektur API (Referensi Statistik)](../referensi-statistik/05-sensitivitas-duplikasi-dan-arsitektur-api.md)
