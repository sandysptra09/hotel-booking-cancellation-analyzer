# 05 — Panduan Pengujian Analisis Lead Time (`/analisis-lead-time`)

Panduan ini memandu anggota kelompok dalam menguji halaman **Analisis Lead Time & Uji Mann–Whitney U** (`/analisis-lead-time`) pada aplikasi **Hotel Booking Cancellation Analyzer**, membaca statistik deskriptif & histogram `lead_time`, serta menafsirkan uji non-parametrik Mann–Whitney U dan *rank-biserial correlation* secara tepat.

---

## 1. Tujuan Pengujian

- **Tujuan halaman:** Mengeksplorasi sebaran waktu tunggu pemesanan hingga tanggal kedatangan (`lead_time` dalam satuan **hari**) serta menguji apakah distribusi `lead_time` berbeda antara reservasi yang **dibatalkan (`is_canceled = 1`)** dan **tidak dibatalkan (`is_canceled = 0`)**.
- **Route aktual:** `/analisis-lead-time`
- **Endpoint aktual yang dipanggil UI:**
  - `GET /api/v1/distributions?variable=lead_time&bins=...` (untuk 4 kartu ringkasan deskriptif & histogram).
  - `GET /api/v1/hypothesis/mann-whitney?target_metric=lead_time&alternative=...&alpha=0.05` (untuk uji Mann–Whitney U & *rank-biserial*).
- **Batasan:** Merupakan analisis observasional pada data historis (2015–2017); perbedaan distribusi tidak membuktikan bahwa `lead_time` panjang *menyebabkan* pembatalan.

---

## 2. Persiapan Pengujian

1. Pastikan server backend (`http://127.0.0.1:8000`) dan frontend (`http://localhost:3000`) sudah berjalan sesuai [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md#4-menjalankan-aplikasi).
2. Buka halaman `/analisis-lead-time` melalui menu **Analisis Lead Time** di sidebar.
3. Pastikan `FilterBar` dalam kondisi awal (tidak ada filter aktif; klik `Atur Ulang Filter` bila diperlukan).

---

## 3. Mengenal Komponen Halaman

| Komponen / Kontrol UI Aktual | Peran pada `/analisis-lead-time` |
| :--- | :--- |
| **`AppShell` & `PageHeader`** | Kerangka navigasi dan judul **"Analisis Lead Time & Uji Mann–Whitney U"** beserta badge `Sampel: n = 119.390` (mengikuti `useLeadTimeDistributionQuery`). |
| **`FilterBar` & `IsCanceledIgnoredNotice`** | Filter global; apabila `is_canceled` aktif di `FilterBar`, kotak kuning `IsCanceledIgnoredNotice` tampil otomatis. |
| **`LeadTimeDistributionPanel`** | Panel atas berisi 4 `KpiCard` statistik deskriptif (`Mean`, `Median`, `Kuartil Q1–Q3`, `Rentang Min–Maks`), dropdown **`Jumlah Bin`** (`10`, `20`, `30`, `50`), dan grafik histogram Recharts. |
| **`MannWhitneyPanel`** | Panel bawah berisi dropdown **`Arah Uji`** (`two-sided`, `greater`, `less`), 4 kartu metrik uji (`Statistik U`, `p-value` via `PValueDisplay`, `Effect Size Rank-Biserial r`, `Keputusan terhadap H0`), tabel perbandingan kelompok `is_canceled = 1` vs `0`, serta `MethodologyNote`. |

---

## 4. Pengujian Statistik Deskriptif & Histogram `lead_time`

Pada kondisi tanpa filter (`n = 119.390`, `Jumlah Bin = 20` default), periksa keempat `KpiCard` dan histogram pada `LeadTimeDistributionPanel`:

1. **Verifikasi 4 `KpiCard` aktual:**
   - **Mean `lead_time`:** **`104,01 hari`** (subjudul: `SD (ddof=1): 106,86 hari`).
   - **Median `lead_time`:** **`69,0 hari`** (subjudul: `IQR: 142,0 hari`).
   - **Kuartil (Q1 – Q3):** **`18,0 – 160,0`** hari.
   - **Rentang (Min – Maks):** **`0 – 737 hari`** (`n = 119.390 observasi`).
2. **Simulasi dropdown `Jumlah Bin` (`#bins-select`):**
   - Ubah nilai dari **`20`** ke **`10`**, **`30`**, dan **`50`**.
   - **Hasil yang diharapkan:** Setiap perubahan memicu request `GET /api/v1/distributions?variable=lead_time&bins=...`; lebar batang dan jumlah batang histogram berubah (semakin banyak bin, semakin rinci bentuk distribusi miring kanan / *right-skewed*), sedangkan 4 `KpiCard` tetap sama.
3. **Verifikasi Tooltip:** Arahkan kursor (*hover*) ke beberapa batang histogram dan pastikan tooltip menampilkan rentang hari dan `Jumlah Reservasi`.

---

## 5. Pengujian Uji Mann–Whitney U & *Rank-Biserial Correlation*

Pada `MannWhitneyPanel` (tanpa filter, `n = 119.390`, `Arah Uji = Two-sided (Dua sisi)`):

1. **Verifikasi 4 kartu hasil uji:**
   - **Statistik U:** **`2.291.186.266,5`** (`Metode: asymptotic | Ties: Ya`). *(Catatan UI: `formatInt` membulatkan tampilan angka desimal `.5` atau menampilkannya sesuai format lokal; nilai presisi backend adalah `2291186266.5`).*
   - **`p-value` ($\alpha = 0{,}05$):** **`p < 0,001`** (`log10(p) ≈ -2.600,8` akibat *floating-point underflow*).
   - **Effect Size (Rank-Biserial r):** **`0,3785`** (keterangan: `Positif = is_canceled=1 berperingkat lebih tinggi`).
   - **Keputusan terhadap $H_0$:** **`Tolak H0 (Distribusi Berbeda)`** (`n = 119.390`).
2. **Verifikasi Tabel Kelompok Outcome:**
   - **Dibatalkan (`is_canceled=1`):** `n = 44.224` | Median **`113,0`** hari | $Q_1 = 48{,}0$ | $Q_3 = 214{,}0$ | IQR = **`166,0`** hari.
   - **Tidak Dibatalkan (`is_canceled=0`):** `n = 75.166` | Median **`45,0`** hari | $Q_1 = 9{,}0$ | $Q_3 = 124{,}0$ | IQR = **`115,0`** hari.
3. **Simulasi dropdown `Arah Uji` (`alternative` — `#mw-alt`):**

| Pilihan Dropdown (`alternative`) | Hipotesis Alternatif yang Diuji | Hasil Aktual yang Diharapkan |
| :--- | :--- | :--- |
| **`Two-sided (Dua sisi)`** *(Default)* | Distribusi `is_canceled=1` dan `0` berbeda. | `p < 0,001` (`log10 p ≈ -2.600,8`), **Tolak $H_0$**. |
| **`Greater (1 > 0)`** | Kelompok `is_canceled=1` cenderung berperingkat lebih tinggi. | `p < 0,001` (`log10 p ≈ -2.601,1`), **Tolak $H_0$**. |
| **`Less (1 < 0)`** | Kelompok `is_canceled=1` cenderung berperingkat lebih rendah. | **`p = 1,0000`** (`log10(p) = 0,00`), **Gagal Tolak $H_0$**. |

*(Pada ketiga pilihan di atas, nilai `Statistik U`, `Rank-Biserial r = 0,3785`, dan tabel median/IQR tidak berubah; hanya `p-value` dan `Keputusan` yang berubah).*

---

## 6. Cara Membaca Hasil & Peringatan Metodologis

1. **Mengapa mean (`104,01`) jauh lebih besar dari median (`69,0`)?** Karena distribusi `lead_time` miring ke kanan (*right-skewed*) hingga `737` hari, sehingga median dan IQR lebih tahan terhadap nilai ekstrem.
2. **Makna `r = +0,3785`:** Karena backend menempatkan `is_canceled = 1` sebagai kelompok pertama, tanda positif berarti reservasi yang **dibatalkan** secara konsisten cenderung memiliki peringkat `lead_time` **lebih tinggi** daripada yang tidak dibatalkan.
3. **Bukan uji median langsung:** Perhatikan kotak **`Catatan Interpretasi Mann–Whitney U`** di bagian bawah: *“Uji Mann–Whitney U mengevaluasi perbedaan distribusi peringkat antara kedua kelompok; uji ini bukan merupakan uji perbedaan median secara otomatis kecuali bentuk distribusi kedua kelompok sebanding.”* Karena IQR `canceled` (`166` hari) berbeda dari `not_canceled` (`115` hari), perbedaan median (`113` vs `45`) hanyalah ringkasan deskriptif pendukung.

---

## 7. Simulasi Filter Global (`FilterBar`) dan Perilaku Khusus `is_canceled`

| Filter di `FilterBar` | Dampak pada `LeadTimeDistributionPanel` | Dampak pada `MannWhitneyPanel` |
| :--- | :--- | :--- |
| `hotel`, `customer_type`, `deposit_type`, `market_segment`, `lead_time_min`/`max` (`Enter`/`blur`) | **Diterapkan.** Memperbarui `n`, KPI, dan histogram. | **Diterapkan.** Menguji ulang Mann–Whitney pada subpopulasi terfilter. |
| **`is_canceled` (mis. `Dibatalkan (1)`)** | **Diterapkan.** `PageHeader` & histogram menampilkan khusus `n = 44.224` (atau `75.166` jika `0`). | **Diabaikan (`stripOutcomeFilter`).** Tetap membandingkan kedua kelas (`n = 119.390`) dan `IsCanceledIgnoredNotice` tampil di atas halaman. |

**Skenario *Edge Case*:**
- Jika Anda menyaring `deposit_type = Non Refund` atau rentang `lead_time` yang hanya menyisakan satu kelas `is_canceled`, `MannWhitneyPanel` dapat menampilkan `ErrorState` (`HTTP 422`: kedua kelompok harus tidak kosong), sedangkan filter `lead_time_min = 999` (+ Enter) memunculkan `EmptyState` pada kedua panel.
- Klik **`Atur Ulang Filter`** untuk mengembalikan seluruh tampilan ke kondisi awal.

---

## 8. Pertanyaan Presentasi dan Jawaban

1. **Mengapa menggunakan uji Mann–Whitney U, bukan *independent t-test*?**  
   Karena `lead_time` berdistribusi sangat miring ke kanan (*right-skewed*, 0–737 hari) dan tidak berdistribusi normal; Mann–Whitney U berbasis peringkat sehingga tahan terhadap *skewness* dan *outlier*.
2. **Apakah uji Mann–Whitney U berarti menguji perbedaan median `113` vs `45` hari?**  
   **Tidak secara otomatis.** Mann–Whitney U menguji perbedaan distribusi/dominasi peringkat antar kelompok. Ia baru setara uji median jika bentuk dan sebaran distribusi kedua kelompok sebanding, padahal IQR keduanya berbeda (`166` vs `115` hari).
3. **Apa arti *Rank-Biserial Correlation* `r = +0,3785`?**  
   Ukuran efek non-parametrik pada rentang $[-1, +1]$. Nilai positif `+0,3785` menunjukkan kelompok `is_canceled = 1` cenderung memiliki peringkat `lead_time` lebih tinggi daripada `is_canceled = 0`.
4. **Mengapa pada `alternative = less` hasilnya `p = 1,0000` (Gagal Tolak $H_0$)?**  
   Karena data aktual justru menunjukkan arah sebaliknya (`canceled` memiliki `lead_time` lebih panjang), sehingga tidak ada bukti untuk mendukung hipotesis satu sisi bahwa `canceled < not_canceled`.
5. **Mengapa ketika `is_canceled = 1` dipilih di `FilterBar`, jumlah sampel histogram (`44.224`) berbeda dari jumlah sampel Mann–Whitney (`119.390`)?**  
   Karena histogram deskriptif masih boleh melihat satu subkelompok saja, sedangkan uji Mann–Whitney U wajib membandingkan kedua kelompok (`0` dan `1`) sehingga `is_canceled` dinonaktifkan pada panel Mann–Whitney.
6. **Apakah hasil ini membuktikan bahwa memesan terlalu jauh hari *menyebabkan* pembatalan?**  
   **Tidak.** Ini adalah studi observasional; asosiasi menunjukkan pola dalam data historis, bukan hubungan sebab-akibat langsung.

---

## 9. Checklist Pengujian Analisis Lead Time

| ID | Skenario | Langkah / Hasil yang Diharapkan | Status |
| :-: | :--- | :--- | :---: |
| `LT-01` | Buka `/analisis-lead-time` | Halaman terbuka tanpa error; `Sampel: n = 119.390`. | `Belum Diuji` |
| `LT-02` | Verifikasi 4 `KpiCard` deskriptif | Mean `104,01 hari` (`SD 106,86`), Median `69,0 hari` (`IQR 142,0`), Q1–Q3 `18,0–160,0`, Min–Maks `0–737`. | `Belum Diuji` |
| `LT-03` | Ubah dropdown `Jumlah Bin` (`10`, `20`, `30`, `50`) | Histogram diperbarui sesuai jumlah bin; KPI deskriptif tetap konstan. | `Belum Diuji` |
| `LT-04` | Hover batang histogram | Tooltip menampilkan rentang hari dan jumlah reservasi. | `Belum Diuji` |
| `LT-05` | Verifikasi hasil Mann–Whitney (`two-sided`) | `method: asymptotic`, `Ties: Ya`, `p < 0,001`, `r = 0,3785`, `Tolak H0`. | `Belum Diuji` |
| `LT-06` | Verifikasi tabel kelompok outcome | `is_canceled=1`: `n=44.224`, Median `113,0`, IQR `166,0`; `is_canceled=0`: `n=75.166`, Median `45,0`, IQR `115,0`. | `Belum Diuji` |
| `LT-07` | Ubah `Arah Uji` ke `Greater (1 > 0)` | `p < 0,001`, `Tolak H0 (Distribusi Berbeda)`. | `Belum Diuji` |
| `LT-08` | Ubah `Arah Uji` ke `Less (1 < 0)` | `p = 1,0000`, `Gagal Tolak H0`. | `Belum Diuji` |
| `LT-09` | Cek `MethodologyNote` Mann–Whitney | Tampil peringatan eksplisit bahwa uji ini bukan uji median otomatis. | `Belum Diuji` |
| `LT-10` | Aktifkan `is_canceled = 1` di `FilterBar` | `IsCanceledIgnoredNotice` tampil; histogram menyaring `44.224`, Mann–Whitney tetap `119.390`. | `Belum Diuji` |
| `LT-11` | Uji `EmptyState` (`lead_time_min = 999` + Enter) & Reset | `EmptyState` tampil, lalu pulih setelah klik `Atur Ulang Filter`. | `Belum Diuji` |

---

## 10. Referensi

- [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md)
- [04 — Panduan Pengujian Uji Hipotesis](./04-uji-hipotesis.md)
- [06 — Panduan Pengujian Eksplorasi Dataset](./06-eksplorasi-dataset.md)
- [06 — Metodologi Statistik](../06-statistical-methodology.md)
- [10 — Kontrak API (v1.1)](../10-API-contract.md)
- [04 — Uji Mann–Whitney U dan Rank-Biserial Correlation (Referensi Statistik)](../referensi-statistik/04-mann-whitney-dan-rank-biserial.md)
