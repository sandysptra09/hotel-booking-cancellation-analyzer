# 04 — Panduan Pengujian Uji Hipotesis (`/uji-hipotesis`)

Panduan ini memandu anggota kelompok dalam menguji halaman **Uji Hipotesis & Analisis Sensitivitas** (`/uji-hipotesis`) pada aplikasi **Hotel Booking Cancellation Analyzer**, memahami hasil uji Chi-Square, mekanisme *fallback* (*Fisher's Exact Test* dan *Monte Carlo Chi-Square*), *Cramér's V*, serta tab **Analisis Sensitivitas Duplikasi**.

---

## 1. Tujuan Pengujian

- **Tujuan halaman:** Menguji apakah terdapat **asosiasi statistik** antara variabel penjelas kategorikal (`hotel`, `customer_type`, `deposit_type`, `market_segment`) dan status pembatalan `is_canceled`, sekaligus mengevaluasi sensitivitas hasil terhadap keberadaan *exact duplicates*.
- **Route aktual:** `/uji-hipotesis`
- **Endpoint aktual yang dipanggil UI:**
  - Tab 1 (**Uji Independensi Chi-Square**): `GET /api/v1/hypothesis/chi-square`
  - Tab 2 (**Analisis Sensitivitas Duplikasi**): `GET /api/v1/sensitivity/duplicates`
- **Perbedaan dengan analisis probabilitas:** Halaman `/probabilitas` hanya mendeskripsikan proporsi dan interval kepercayaan, sedangkan `/uji-hipotesis` melakukan **uji inferensial** ($p$-value terhadap $\alpha = 0{,}05$) dan mengukur kekuatan asosiasi (*Cramér's V*).

---

## 2. Persiapan Pengujian

1. Pastikan backend (`http://127.0.0.1:8000`) dan frontend (`http://localhost:3000`) sudah berjalan sesuai [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md#4-menjalankan-aplikasi).
2. Buka halaman `/uji-hipotesis` melalui menu **Uji Hipotesis** di sidebar.
3. Pastikan `FilterBar` dalam kondisi awal (tidak ada filter aktif; klik `Atur Ulang Filter` bila diperlukan).

---

## 3. Mengenal Komponen Halaman

| Komponen / Elemen UI Aktual | Peran pada `/uji-hipotesis` |
| :--- | :--- |
| **`AppShell` & `PageHeader`** | Kerangka navigasi dan judul **"Uji Hipotesis & Analisis Sensitivitas"** beserta badge `Sampel: n = ...` dan `excluded_missing_count`. |
| **`FilterBar` & `IsCanceledIgnoredNotice`** | Filter global di atas halaman; jika `is_canceled` aktif di `FilterBar`, kotak kuning `IsCanceledIgnoredNotice` tampil otomatis. |
| **Tabs Navigasi (`TabsList`)** | Dua tab: **`Uji Independensi Chi-Square`** (default) dan **`Analisis Sensitivitas Duplikasi`**. |
| **`ChiSquarePanel`** | Panel utama Tab 1 yang memuat dropdown `#chi-var`, badge `Analisis Eksploratori` (untuk `deposit_type` & `market_segment`), 4 kartu hasil uji, peringatan asumsi (*expected frequencies*), tabel kontingensi observasi vs harapan, serta `MethodologyNote`. |
| **`PValueDisplay`** | Komponen khusus yang menampilkan `p_value_display` (mis. `p < 0,001`) serta keterangan *underflow* / `log10(p)` bila tersedia. |
| **`SensitivityPanel`** | Panel utama Tab 2 yang memuat kotak peringatan metodologis dan tabel perbandingan metrik `Dataset Utama` (`119.390`) vs `Tanpa Duplikat Sementara` (`87.396`) beserta kolom `Selisih`. |

---

## 4. Konsep Dasar Uji Hipotesis

- **Hipotesis Nol ($H_0$):** Tidak ada asosiasi antara variabel kategorikal yang diuji dan `is_canceled` (kedua variabel saling independen).
- **Hipotesis Alternatif ($H_1$):** Terdapat asosiasi antara variabel kategorikal yang diuji dan `is_canceled`.
- **Tingkat Signifikansi ($\alpha = 0{,}05$):** Ambang batas keputusan standar proyek.
- **Statistik Uji & *Degrees of Freedom* ($df$):** $\chi^2$ mengukur seberapa jauh frekuensi observasi menyimpang dari frekuensi harapan di bawah $H_0$; $df = (r - 1)(c - 1)$.
- ***P-value* & Aturan Keputusan:** Peluang memperoleh statistik se-ekstrem data aktual apabila $H_0$ benar. Jika $p < 0{,}05$ $\to$ **Tolak $H_0$ (Signifikan)**; jika $p \ge 0{,}05$ $\to$ **Gagal Tolak $H_0$**.
- **Signifikansi Statistik $\ne$ Kekuatan Asosiasi:** Pada sampel besar, $p < 0{,}001$ mudah terjadi walaupun kekuatan asosiasinya kecil; kekuatan asosiasi dilihat dari *Cramér's V*, bukan *p-value*. Hasil ini bersifat observasional dan **tidak membuktikan kausalitas**.

---

## 5. Simulasi Pengujian Chi-Square

Pada kondisi tanpa filter (`n = 119.390`, $\alpha = 0{,}05$), uji seluruh **4 opsi** pada dropdown **Variabel Kategorikal yang Diuji terhadap `is_canceled`**:

| Variabel | Status Desain | Metode (`method`) | $\chi^2$ | $df$ | `p_value_display` | Cramér's V | Keputusan |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`hotel`** *(Default)* | Utama | `pearson_chi2` | `2.225,52` | `1` | `p < 0,001` | `0,1365` | Tolak $H_0$ |
| **`customer_type`** | Utama | `pearson_chi2` | `2.222,50` | `3` | `p < 0,001` | `0,1364` | Tolak $H_0$ |
| **`deposit_type`** | Eksploratori | `pearson_chi2` | `27.677,33` | `2` | `p < 0,001` | `0,4815` | Tolak $H_0$ |
| **`market_segment`** | Eksploratori | `monte_carlo_chi2` | `8.497,22` | `7` | `p < 0,001` (`log10 = -3,70`) | `0,2668` | Tolak $H_0$ |

**Cara membaca tabel kontingensi di bawah kartu hasil:**
- Setiap sel menampilkan **frekuensi observasi** ($O$) diikuti **frekuensi harapan** ($E$) di dalam tanda kurung, misalnya pada `City Hotel`: `46.228 (49.944,9)` untuk `0` dan `33.102 (29.385,1)` untuk `1`.
- Selisih besar antara angka observasi dan angka harapan di dalam kurung menjadi penyumbang utama besarnya nilai $\chi^2$.

---

## 6. Asumsi Uji Chi-Square & Kebijakan *Fallback* Aktual

Uji Chi-Square mengasumsikan data berbentuk frekuensi kategori, observasi independen, dan *expected frequencies* ($E_{ij}$) yang memadai. Jika banyak sel memiliki $E_{ij} < 5$ atau ada sel dengan $E_{ij} < 1$, aproksimasi distribusi $\chi^2$ menjadi kurang andal.

Implementasi aktual di [hypothesis.py](../../backend/app/services/hypothesis.py#L95-L135) menerapkan aturan **otomatis berdasarkan kondisi tabel** (bukan preferensi pengguna):
1. Hitung Pearson Chi-Square awal (`correction=False`).
2. Jika `cells_below_1 > 0` **ATAU** `pct_below_5 > 20.0`:
   - Jika tabel berukuran **`2 × 2`**: otomatis beralih ke **Fisher's Exact Test** (`method = "fisher_exact"`).
   - Jika tabel berukuran **selain `2 × 2` ($r \times c$)**: otomatis beralih ke **Monte Carlo Chi-Square** (`method = "monte_carlo_chi2"`, `5.000` replikasi, `seed = 42`).
3. Jika kriteria di atas tidak terpenuhi, **Pearson Chi-Square** (`pearson_chi2`) tetap digunakan (disertai peringatan jika ada sel $< 5$ tetapi $\le 20\%$ dan tidak ada sel $< 1$).

---

## 7. Simulasi Kasus *Sparse Cells* dan *Monte Carlo* (`market_segment`)

1. Pilih **`Segmen Pasar (market_segment) — Eksploratori`** pada dropdown `#chi-var`.
2. **Hasil yang diharapkan:**
   - Badge **`Analisis Eksploratori`** muncul.
   - Kartu statistik menunjukkan `8.497,22`, `df = 7`, `Metode: monte_carlo_chi2`.
   - `Cramér's V = 0,2668`.
   - Kotak peringatan asumsi muncul: *"Sparse expected frequencies detected (min=0.74, cells<5=2/16 [12.5%], cells<1=1). Pearson chi-square approximation may be unreliable."*
   - `PValueDisplay` menampilkan `p < 0,001` (`p = 0,000200`, `log10(p) = -3,70`).
3. **Makna:** Karena baris `Undefined` hanya memiliki 2 observasi sehingga menghasilkan frekuensi harapan minimum `0,74 < 1`, aproksimasi asimtotik Pearson tidak andal untuk menghitung *p-value*. Oleh sebab itu, backend mensimulasikan `5.000` tabel acak dengan total baris/kolom tetap (*Monte Carlo*) untuk mengestimasi *p-value* (`0,000200`).

---

## 8. Memahami *Cramér's V*

- **Fungsi:** Mengukur kekuatan asosiasi antara dua variabel kategorikal pada rentang **`0`** (tidak ada asosiasi) hingga **`1`** (asosiasi sempurna).
- **Mengapa penting:** Pada $N = 119.390$, seluruh 4 variabel menghasilkan `p < 0,001`, tetapi kekuatan asosiasinya berbeda jauh: `hotel` (`0,1365`) dan `customer_type` (`0,1364`) memiliki asosiasi relatif kecil, `market_segment` (`0,2668`) lebih besar, dan `deposit_type` (`0,4815`) paling besar di antara keempatnya.
- **Catatan konteks:** Kekuatan nilai *Cramér's V* harus dinilai berdasarkan konteks penelitian dan dimensi tabel ($\min(r-1, c-1)$), tanpa menjadikan patokan ambang batas kategorik sebagai aturan mutlak universal.

---

## 9. Filter Global dan *Edge Cases* (Termasuk Skenario HTTP `422`)

- **Filter `is_canceled`:** Diabaikan otomatis pada uji Chi-Square (memunculkan **`IsCanceledIgnoredNotice`**), karena pengujian asosiasi membutuhkan kedua kelas `0` dan `1`.
- **Filter lainnya (`customer_type`, `deposit_type`, `market_segment`, `lead_time_min`/`lead_time_max`):** Menyaring populasi uji sebelum tabel kontingensi dibentuk.
- **Skenario Error Degeneratif (`HTTP 422`) — Wajib Diuji:**
  1. Pada dropdown Chi-Square (`#chi-var`), pilih **`Jenis Hotel (hotel) — Utama`**.
  2. Pada `FilterBar` di atas, ubah **`Jenis Hotel (hotel)`** menjadi **`City Hotel`**.
  3. **Hasil yang diharapkan:** Karena seluruh baris tersisa hanya `City Hotel` (tabel hanya punya 1 baris, tidak lagi $2 \times 2$), backend menolak dengan **HTTP `422`** dan UI menampilkan `ErrorState` bertuliskan **`"Sampel Tidak Mencukupi untuk Pengujian Statistik"`** — *"Degenerate contingency table: both variables must have at least 2 observed levels."* beserta tombol **`Coba Lagi`**.
  4. **Pemulihan:** Klik **`Atur Ulang Filter`** pada `FilterBar` (atau ganti variabel uji ke `customer_type`).
  *(Catatan: respons `422` ini adalah validasi statistik yang disengaja dan ditangani UI dengan baik; berbeda dari error server mati yang belum diuji langsung di sesi browser).*

---

## 10. Simulasi Pengujian Sensitivitas Duplikat

1. Klik tab kedua: **`Analisis Sensitivitas Duplikasi`**.
2. **Hasil aktual yang diharapkan (`SensitivityPanel`):**
   - Peringatan metodologis tentang asumsi independensi observasi tampil di bagian atas.
   - Ringkasan baris: **Baris asli `119.390`** | **Duplikat persis tambahan `31.994`** | **Baris terdeduplikasi sementara `87.396`**.
   - Perbandingan metrik utama & selisihnya ($\Delta = \text{Full} - \text{Deduplicated}$):
     - *Probabilitas Pembatalan Keseluruhan*: `37,04%` vs `27,49%` (selisih `9,55%`).
     - *Chi-Square `hotel` (Cramér's V)*: `0,1365` vs `0,0716` (selisih `0,0649`).
     - *Chi-Square `customer_type` (Cramér's V)*: `0,1364` vs `0,1271` (selisih `0,0094`).
     - *Mann–Whitney U `lead_time` (Rank-Biserial)*: `0,3785` vs `0,2926` (selisih `0,0859`).
3. **Verifikasi `FilterBar`:** Ubah salah satu filter di `FilterBar` (misalnya `hotel = Resort Hotel`). Amati bahwa angka pada tab Sensitivitas **tidak berubah** karena endpoint `/api/v1/sensitivity/duplicates` memang dirancang berjalan pada perbandingan dataset global penuh vs deduplikasi sementara.
4. **Interpretasi:** Kedua skenario ditampilkan secara transparan tanpa mengklaim salah satu versi pasti benar; dataset utama tetap mempertahankan seluruh `119.390` baris.

---

## 11. Skenario Interpretasi

- **`p < 0,05` dengan Cramér's V relatif kecil (`hotel`, `V = 0,1365`):** Asosiasi nyata secara statistik karena $N$ besar, tetapi kekuatan hubungannya secara praktis tergolong kecil.
- **`p < 0,05` dengan asosiasi lebih besar (`deposit_type`, `V = 0,4815`):** Asosiasi eksploratif yang jauh lebih kuat antara tipe deposit dan pembatalan, namun tetap **bukan** bukti kausal.
- ***Sparse cells* + *Monte Carlo* (`market_segment`):** Peringatan `cells<1=1` menjelaskan mengapa backend memakai `monte_carlo_chi2` alih-alih `pearson_chi2`.
- **Perbedaan sebelum/sesudah deduplikasi:** Penurunan *Cramér's V* `hotel` dari `0,1365` menjadi `0,0716` menunjukkan bahwa sebagian kekuatan asosiasi pada `hotel` sensitif terhadap baris duplikat di `City Hotel`.

---

## 12. Pertanyaan Presentasi dan Jawaban

1. **Apa tujuan uji Chi-Square pada aplikasi ini?**  
   Menguji apakah terdapat asosiasi statistik antara variabel kategorikal (`hotel`, `customer_type`, `deposit_type`, `market_segment`) dan status pembatalan `is_canceled`.
2. **Apa $H_0$ dan $H_1$ yang diuji?**  
   $H_0$: kedua variabel saling independen (proporsi pembatalan sama antar kategori); $H_1$: kedua variabel berasosiasi.
3. **Apa arti *p-value*?**  
   Peluang mendapatkan statistik $\chi^2$ sebesar atau lebih ekstrem dari yang teramati apabila $H_0$ benar. *P-value* **bukan** peluang bahwa $H_0$ benar.
4. **Mengapa menggunakan $\alpha = 0{,}05$?**  
   Merupakan batas toleransi galat tipe I konvensional (5%) yang ditetapkan sejak desain penelitian.
5. **Apa arti *degrees of freedom* ($df$)?**  
   Jumlah sel bebas pada tabel kontingensi: $(r - 1)(c - 1)$ (misalnya `hotel` $2\times 2$ memiliki $df = 1$; `market_segment` $8\times 2$ memiliki $df = 7$).
6. **Apa perbedaan *observed* dan *expected frequency*?**  
   *Observed* ($O$) adalah jumlah kasus nyata pada data; *expected* ($E$) adalah jumlah yang diharapkan terjadi jika $H_0$ benar.
7. **Kapan *Fisher's Exact Test* digunakan?**  
   Otomatis digunakan sebagai *fallback* oleh backend ketika tabel berukuran `2 × 2` memiliki sel dengan $E < 1$ atau $> 20\%$ sel memiliki $E < 5$.
8. **Mengapa *Monte Carlo Chi-Square* diperlukan pada `market_segment`?**  
   Karena `market_segment` berukuran $8 \times 2$ (bukan $2 \times 2$) dan memiliki sel dengan $E = 0{,}74 < 1$ (`Undefined`), sehingga simulasi permutasi `5.000` replikasi dipakai untuk mengestimasi *p-value* tanpa bergantung pada aproksimasi asimtotik.
9. **Apa arti *Cramér's V* dan mengapa *p-value* kecil tidak otomatis berarti asosiasi kuat?**  
   *Cramér's V* mengukur kekuatan asosiasi ($0$–$1$). Pada sampel sangat besar (`119.390`), efek kecil sekalipun menghasilkan `p < 0,001`, sehingga *Cramér's V* wajib dibaca untuk menilai arti praktisnya.
10. **Mengapa dilakukan analisis sensitivitas duplikat, dan apakah hasil uji ini membuktikan sebab-akibat?**  
    Sensitivitas duplikat mengevaluasi dampak `31.994` baris duplikat persis terhadap kestabilan temuan tanpa menghapus data utama. Seluruh hasil uji **tidak membuktikan hubungan sebab-akibat** karena data bersifat observasional.

---

## 13. Keterbatasan Analisis

- Bersifat observasional historis (2015–2017): **dilarang menarik kesimpulan kausal**.
- Retensi `31.994` duplikat persis berpotensi memengaruhi asumsi independensi observasi.
- *Multiple testing*: Aplikasi menampilkan *unadjusted p-value* secara default tanpa koreksi Holm global otomatis karena tidak ada definisi *family of hypotheses* tunggal untuk kueri *ad-hoc* antarfilter; variabel `deposit_type` dan `market_segment` ditandai eksploratori.
- *P-value* pada `hotel` dan `customer_type` mengalami *floating-point underflow* (`p < 0,001`), sehingga kekuatan asosiasi harus dinilai dari *Cramér's V*.

---

## 14. Checklist Pengujian Uji Hipotesis

| ID | Skenario | Langkah / Hasil yang Diharapkan | Status |
| :-: | :--- | :--- | :---: |
| `HYP-01` | Buka `/uji-hipotesis` | Halaman terbuka; Tab `Uji Independensi Chi-Square` aktif. | `Belum Diuji` |
| `HYP-02` | Cek data awal (`hotel`) | $\chi^2 = 2.225,52$, $df = 1$, `pearson_chi2`, `p < 0,001`, $V = 0,1365$. | `Belum Diuji` |
| `HYP-03` | Pilih variabel `customer_type` | $\chi^2 = 2.222,50$, $df = 3$, `pearson_chi2`, `p < 0,001`, $V = 0,1364$. | `Belum Diuji` |
| `HYP-04` | Pilih variabel `deposit_type` | Badge `Analisis Eksploratori` muncul; $\chi^2 = 27.677,33$, $df = 2$, $V = 0,4815$. | `Belum Diuji` |
| `HYP-05` | Pilih variabel `market_segment` | Badge `Analisis Eksploratori` muncul; $\chi^2 = 8.497,22$, $df = 7$, $V = 0,2668$. | `Belum Diuji` |
| `HYP-06` | Cek H0/H1 & keputusan | Hipotesis $H_0/H_1$ dan badge `Tolak H0 (Signifikan)` tampil jelas. | `Belum Diuji` |
| `HYP-07` | Cek tabel kontingensi | Tabel *Observed vs Expected* menampilkan nilai aktual & harapan dalam tanda kurung. | `Belum Diuji` |
| `HYP-08` | Cek *sparse warning* & Monte Carlo | Pada `market_segment`, `Metode: monte_carlo_chi2` dan warning `min=0.74, cells<1=1` tampil. | `Belum Diuji` |
| `HYP-09` | Cek filter `is_canceled = 1` | `IsCanceledIgnoredNotice` tampil dan uji Chi-Square tetap berjalan pada `0` & `1`. | `Belum Diuji` |
| `HYP-10` | Uji kasus degenerat HTTP `422` | Pilih `variable = hotel` + `FilterBar hotel = City Hotel`; UI tampilkan `"Sampel Tidak Mencukupi untuk Pengujian Statistik"`. | `Belum Diuji` |
| `HYP-11` | Klik `Atur Ulang Filter` | Kondisi pulih dan hasil Chi-Square `hotel` kembali normal. | `Belum Diuji` |
| `HYP-12` | Buka tab `Analisis Sensitivitas Duplikasi` | Tab berpindah ke `SensitivityPanel` tanpa error. | `Belum Diuji` |
| `HYP-13` | Cek jumlah baris sensitivitas | Baris asli `119.390`, duplikat tambahan `31.994`, terdeduplikasi `87.396`. | `Belum Diuji` |
| `HYP-14` | Cek perbandingan ukuran efek & selisih | Angka `37,04%` vs `27,49%`, `hotel` `0,1365` vs `0,0716`, `customer_type` `0,1364` vs `0,1271`, `lead_time` `0,3785` vs `0,2926`. | `Belum Diuji` |
| `HYP-15` | Ubah `FilterBar` saat di Tab Sensitivitas | Angka pada `SensitivityPanel` **tidak berubah** (sesuai desain global). | `Belum Diuji` |
| `HYP-16` | Cek console & responsivitas | Tidak ada error JS/CORS tak terduga (selain `422` pada `HYP-10`). | `Belum Diuji` |

---

## 15. Referensi

- [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md)
- [02 — Panduan Pengujian Analisis Probabilitas](./02-analisis-probabilitas.md)
- [03 — Panduan Pengujian Confidence Interval](./03-confidence-interval.md)
- [06 — Metodologi Statistik](../06-statistical-methodology.md)
- [10 — Kontrak API (v1.1)](../10-API-contract.md)
- [03 — Uji Chi-Square, Fisher's Exact Test, Monte Carlo Chi-Square, dan Cramér's V (Referensi Statistik)](../referensi-statistik/03-uji-chi-square-fisher-monte-carlo-cramers-v.md)
