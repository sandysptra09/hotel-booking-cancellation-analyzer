# 03 — Panduan Pengujian *Confidence Interval* (`/probabilitas`)

Panduan ini memandu anggota kelompok dalam menguji dan memahami fitur **Wilson *Confidence Interval* (CI)** pada aplikasi **Hotel Booking Cancellation Analyzer**, sekaligus menyiapkan pemahaman konseptual untuk presentasi akademik.

> **Penegasan Penting:** Fitur *Confidence Interval* **tidak memiliki halaman UI terpisah**. Seluruh tampilan dan kontrol *Confidence Interval* terintegrasi langsung pada halaman **`/probabilitas`** (**Analisis Probabilitas**).

---

## 1. Tujuan Pengujian

- **Tujuan fitur:** Menyajikan rentang ketidakpastian (*interval estimate*) di sekitar proporsi pembatalan empiris agar pengguna tidak hanya melihat satu angka titik (*point estimate*), tetapi juga presisi estimasinya berdasarkan ukuran sampel.
- **Lokasi tampilan di aplikasi:** Halaman **`/probabilitas`** (di dalam `ProbabilityPanel`).
- **Hubungan endpoint backend vs UI:**
  - Backend menyediakan dua endpoint yang memanggil `compute_wilson_ci()`: `GET /api/v1/probability` (mengembalikan keseluruhan + seluruh kategori) dan `GET /api/v1/confidence-interval` (untuk satu kelompok spesifik).
  - Pada antarmuka web saat ini, halaman `/probabilitas` **hanya memanggil `GET /api/v1/probability`** karena responsnya sudah memuat seluruh Wilson CI keseluruhan maupun per kategori. (Helper `apiClient.getConfidenceInterval()` tersedia di `frontend/src/lib/api/client.ts`, tetapi tidak dipanggil langsung oleh halaman UI).
- **Batasan:** *Confidence Interval* mengestimasi ketidakpastian parameter proporsi pada populasi yang dianalisis, **bukan** prediksi hasil reservasi individual di masa depan.

---

## 2. Persiapan Pengujian

1. Pastikan server backend (`http://127.0.0.1:8000`) dan frontend (`http://localhost:3000`) sudah berjalan sesuai [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md#4-menjalankan-aplikasi).
2. Buka halaman `/probabilitas` melalui menu **Analisis Probabilitas** di sidebar.
3. Pastikan `FilterBar` dalam kondisi awal (tidak ada filter aktif; klik `Atur Ulang Filter` bila diperlukan).

---

## 3. Mengenal *Confidence Interval* pada Aplikasi

Pada halaman `/probabilitas` (`ProbabilityPanel`), fitur *Confidence Interval* terdiri atas komponen aktual berikut:

| Komponen / Elemen UI | Peran pada *Confidence Interval* |
| :--- | :--- |
| **Dropdown `Tingkat Kepercayaan (Confidence Level)`** (`#prob-ci-level`) | Mengubah parameter `confidence_level` antara **`90%`** (`0.9`), **`95% (Standar)`** (`0.95`), dan **`99%`** (`0.99`). |
| **`KpiCard` ke-2: `Wilson {90/95/99}% Confidence Interval`** | Menampilkan batas bawah hingga batas atas estimasi proporsi pembatalan **keseluruhan (*overall*)**, misalnya `36,77% – 37,32%`. |
| **Grafik Batang Recharts** | Menampilkan tinggi estimasi titik (*point estimate* dalam `%`) beserta tooltip `n`; **grafik tidak menggambar *error bars* secara visual**. |
| **Tabel Hasil (Kolom paling kanan: `Wilson CI (90/95/99%)`)** | Menampilkan batas bawah–atas Wilson CI untuk setiap kategori pada variabel `group_by` yang dipilih. |
| **`MethodologyNote`** | Menjelaskan secara ringkas mengapa metode **Wilson score** digunakan dibanding pendekatan normal Wald. |

---

## 4. Konsep Dasar *Confidence Interval*

- **Estimasi titik (*point estimate*, $\hat{p}$):** Nilai tunggal hasil sampel (misalnya `37,04%`).
- ***Lower bound* & *upper bound*:** Batas bawah dan batas atas rentang estimasi (misalnya `36,77%` dan `37,32%`).
- ***Margin of error* / lebar interval:** Jarak atau setengah lebar rentang di sekitar estimasi titik (lebar interval = $\text{upper bound} - \text{lower bound}$).
- **Tingkat kepercayaan (*confidence level*):** Ukuran keandalan prosedur estimasi jangka panjang (misalnya `95%`).
- **Interpretasi *frequentist* yang benar untuk 95% CI:**  
  Apabila proses pengambilan sampel dan pembentukan interval 95% diulang berkali-kali dari populasi yang sama, maka sekitar 95% dari interval yang terbentuk akan mencakup nilai proporsi populasi yang sebenarnya.  
  *(Hindari pernyataan keliru seperti "ada peluang 95% bahwa parameter tetap berada di dalam interval yang sudah dihitung ini", atau "ada 95% peluang tamu berikutnya akan membatalkan pesanan").*

---

## 5. Metode *Wilson Score Interval*

Proyek memilih **Wilson Score Interval** dibandingkan *Wald interval* standar ($\hat{p} \pm z\sqrt{\hat{p}(1-\hat{p})/n}$) karena *Wald interval* dapat menghasilkan batas di luar $[0, 1]$ (negatif atau $> 100\%$) dan memiliki cakupan yang buruk ketika proporsi mendekati $0$ atau $1$ (misalnya `Non Refund` `99,36%`) atau ketika ukuran sampel kecil (misalnya `Undefined`, $n = 2$).

### Rumus Matematis & Implementasi Backend

$$\hat{p} = \frac{x}{n}$$

$$\text{CI}_{\text{Wilson}} = \frac{\hat{p} + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat{p}(1 - \hat{p})}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}}$$

- $x$: jumlah kejadian sukses (dalam proyek ini: jumlah reservasi dibatalkan, `is_canceled = 1`).
- $n$: jumlah observasi valid (*trials*).
- $\hat{p}$: proporsi empiris sampel.
- $z$: *critical value* distribusi normal standar berdasarkan tingkat kepercayaan ($z = \Phi^{-1}(1 - \alpha/2)$, sekitar `1,96` untuk `95%`).
- Tanda $-$ menghasilkan *lower bound*; tanda $+$ menghasilkan *upper bound*.

> **Catatan Implementasi Aktual:** Di backend ([probability.py](../../backend/app/services/probability.py#L45-L51)), proyek **tidak** menulis rumus $z$ secara manual dari nol, melainkan memanggil pustaka statistik **`statsmodels.stats.proportion.proportion_confint(count=successes, nobs=trials, alpha=1.0 - confidence_level, method="wilson")`** yang secara matematis ekuivalen dengan rumus di atas.

---

## 6. Simulasi Perhitungan Menggunakan Data Proyek

Mari verifikasi perhitungan **95% Wilson CI** untuk keseluruhan dataset penuh:

1. **Identifikasi $x$ dan $n$:** $x = 44.224$ reservasi dibatalkan, $n = 119.390$ total reservasi.
2. **Hitung $\hat{p}$:**
   $$\hat{p} = \frac{44.224}{119.390} \approx 0{,}370416 \quad (37{,}04\%)$$
3. **Tentukan nilai kritis $z$ untuk 95% ($\alpha = 0{,}05$):** $z \approx 1{,}959964$ ($z^2 \approx 3{,}841459$).
4. **Substitusi ke rumus Wilson:**
   - Penyebut: $1 + \frac{3{,}841459}{119.390} \approx 1{,}000032$
   - Pusat tergeser: $\frac{0{,}370416 + \frac{3{,}841459}{2 \times 119.390}}{1{,}000032} \approx 0{,}370420$
   - Setengah lebar: $\frac{1{,}959964 \times \sqrt{\frac{0{,}370416(1 - 0{,}370416)}{119.390} + \frac{3{,}841459}{4 \times 119.390^2}}}{1{,}000032} \approx 0{,}002739$
5. **Hasil *lower* dan *upper bound*:**
   - *Lower bound*: $0{,}370420 - 0{,}002739 = 0{,}367681$ (**`36,77%`**)
   - *Upper bound*: $0{,}370420 + 0{,}002739 = 0{,}373160$ (**`37,32%`**)
6. **Perbandingan dengan output backend/UI:** Cocok persis dengan `KpiCard` kedua di `/probabilitas` (`36,77% – 37,32%`). *(Backend menghitung dengan presisi floating-point penuh sebelum frontend memformat ke 2 angka desimal).*

---

## 7. Simulasi Pengujian *Confidence Level* (`90%`, `95%`, `99%`)

1. Pastikan `Variabel Pengelompokan (G)` berada pada `Jenis Hotel (hotel)` tanpa filter aktif.
2. Ubah dropdown **Tingkat Kepercayaan (`Confidence Level`)** berturut-turut dari **`90%`** $\to$ **`95% (Standar)`** $\to$ **`99%`**.
3. **Hasil aktual yang diharapkan (Overall `37,04%`):**

| `confidence_level` | Overall Wilson CI | Lebar Interval Overall | `City Hotel` (`41,73%`) | `Resort Hotel` (`27,76%`) |
| :---: | :---: | :---: | :---: | :---: |
| **`90%`** | **`36,81% – 37,27%`** | `0,46` poin % | `41,44% – 42,02%` | `27,40% – 28,13%` |
| **`95%`** | **`36,77% – 37,32%`** | `0,55` poin % | `41,38% – 42,07%` | `27,33% – 28,20%` |
| **`99%`** | **`36,68% – 37,40%`** | `0,72` poin % | `41,28% – 42,18%` | `27,19% – 28,34%` |

- **Mengapa interval semakin lebar?** Tingkat kepercayaan lebih tinggi menuntut nilai kritis $z$ yang lebih besar, sehingga rentang harus diperlebar agar semakin yakin mencakup proporsi populasi sebenarnya.
- **Mengapa *point estimate* tetap `37,04%`?** Karena $\hat{p} = x/n$ hanya bergantung pada data observasi, bukan pada pilihan $z$.

---

## 8. Simulasi *Confidence Interval* Berdasarkan Kelompok (`group_by`)

Uji dropdown **Variabel Pengelompokan (G)** (`hotel`, `customer_type`, `deposit_type`, `market_segment`):
- Pada `hotel` (`95%` CI):
  - **`City Hotel`** ($n = 79.330$): **`41,73%`**, 95% CI **`41,38% – 42,07%`** (lebar `0,69` poin %).
  - **`Resort Hotel`** ($n = 40.060$): **`27,76%`**, 95% CI **`27,33% – 28,20%`** (lebar `0,87` poin %).
- **Pengaruh ukuran sampel:** Semakin besar $n$, semakin kecil galat baku sehingga interval semakin sempit (lebih presisi). Sebaliknya, pada `market_segment` kategori `Undefined` ($n = 2$, `2/2 = 100,00%`), 95% CI merentang sangat lebar dari **`34,24%` hingga `100,00%`**.
- **Catatan penting:** Membandingkan dua *Confidence Interval* secara visual **bukan pengganti uji hipotesis formal** (*Chi-Square* di halaman `/uji-hipotesis`).

---

## 9. Cara Membaca Hasil

1. Baca **estimasi titik** (`Probabilitas`) sebagai pusat perkiraan empiris.
2. Baca **lower bound – upper bound** pada `Wilson CI` sebagai rentang ketidakpastian.
3. Hitung **lebar interval** ($\text{upper} - \text{lower}$) untuk menilai presisi: interval sempit berarti presisi tinggi (sampel besar), interval lebar berarti ketidakpastian tinggi (sampel kecil).
4. Bedakan **lebar CI** (presisi estimasi proporsi) dari **signifikansi statistik uji asosiasi** ($p$-value pada Chi-Square).

---

## 10. Filter Global dan *Edge Cases*

- **Filter `hotel`, `customer_type`, `deposit_type`, `market_segment`, `lead_time_min`/`lead_time_max`:** Menyaring populasi dan memperkecil $n$, sehingga interval kepercayaan biasanya menjadi sedikit lebih lebar. (`lead_time_min`/`lead_time_max` diterapkan via **`Enter`** atau **`blur`**).
- **Filter `is_canceled`:** Diabaikan secara otomatis pada `/probabilitas` dan memunculkan **`IsCanceledIgnoredNotice`**, karena estimasi proporsi pembatalan dan Wilson CI membutuhkan kedua kelompok outcome (`0` dan `1`).
- **Proporsi mendekati `0` atau `1` & sampel kecil:** Pada `Undefined` ($n = 2$, $\hat{p} = 1{,}00$), Wilson CI tetap berada di dalam batas sah $[0, 1]$ (`34,24% – 100,00%`), tidak melampaui `100%`.
- **Tidak ada observasi (`n = 0`):** Backend `compute_wilson_ci()` menangani `trials == 0` dengan mengembalikan `available: false` dan pesan `warning`; di UI, filter `lead_time_min = 999` (+ Enter) menampilkan **`EmptyState`**.
- **State *Loading* & *Error*:** Menampilkan `LoadingState` saat memuat dan `ErrorState` bila request gagal *(catatan: skenario backend mati belum diuji langsung di sesi browser sebelumnya)*.

---

## 11. Pertanyaan Presentasi dan Jawaban

1. **Apa itu *Confidence Interval*?**  
   Rentang nilai yang mengestimasi posisi parameter proporsi populasi sebenarnya beserta tingkat ketidakpastian estimasinya akibat ukuran sampel.
2. **Mengapa proyek menggunakan metode *Wilson*?**  
   Karena *Wilson Score Interval* selalu menjaga batas interval dalam rentang sah `0%–100%` dan jauh lebih akurat dibanding *Wald interval* saat proporsi ekstrem atau ukuran sampel kecil.
3. **Apa arti *confidence level* 95%?**  
   Artinya jika prosedur estimasi diulang berkali-kali dengan cara yang sama, 95% dari interval yang dihasilkan diharapkan mencakup proporsi populasi sebenarnya.
4. **Mengapa interval 99% lebih lebar daripada 90%?**  
   Karena tingkat keyakinan lebih tinggi membutuhkan nilai kritis $z$ yang lebih besar, sehingga rentang estimasi diperlebar.
5. **Mengapa *point estimate* tidak berubah ketika *confidence level* diganti?**  
   Karena estimasi titik (`x / n`) hanya ditentukan oleh data sampel, sedangkan *confidence level* hanya mengatur lebar rentang ketidakpastian di sekitarnya.
6. **Apa arti interval yang lebih lebar?**  
   Menunjukkan ketidakpastian estimasi lebih besar—umumnya karena jumlah observasi (`n`) pada kelompok tersebut kecil.
7. **Apakah dua CI yang tumpang tindih (*overlapping*) membuktikan tidak ada perbedaan?**  
   **Tidak selalu.** Perbandingan visual antar dua CI bukan uji hipotesis formal; untuk menguji asosiasi secara formal digunakan uji Chi-Square di `/uji-hipotesis`.
8. **Apakah CI membuktikan hubungan kausal?**  
   **Tidak.** CI hanya mengukur presisi estimasi deskriptif pada dataset observasional.

---

## 12. Keterbatasan dan Catatan Interpretasi

- CI hanya mengukur **ketidakpastian sampling/prosedural**, tidak menghilangkan bias seleksi maupun keterbatasan representativitas dataset historis 2015–2017.
- Pada dataset utama (`119.390` baris), keberadaan `31.994` baris duplikat persis berpotensi membuat interval tampak sedikit lebih sempit (*overconfident*) karena asumsi independensi observasi.
- Sampel besar menghasilkan interval sangat sempit (`±0,27` poin %), namun tetap tidak membuktikan hubungan sebab-akibat.

---

## 13. Checklist Pengujian *Confidence Interval*

| ID | Skenario | Langkah / Hasil yang Diharapkan | Status |
| :-: | :--- | :--- | :---: |
| `CI-01` | Buka halaman `/probabilitas` | Halaman terbuka tanpa error; `KpiCard` ke-2 menampilkan `Wilson 95% Confidence Interval`. | `Belum Diuji` |
| `CI-02` | Pilih `confidence_level = 90%` | Overall CI berubah menjadi `36,81% – 37,27%`. | `Belum Diuji` |
| `CI-03` | Pilih `confidence_level = 95%` | Overall CI kembali menjadi `36,77% – 37,32%`. | `Belum Diuji` |
| `CI-04` | Pilih `confidence_level = 99%` | Overall CI berubah menjadi `36,68% – 37,40%`. | `Belum Diuji` |
| `CI-05` | Cek konsistensi *point estimate* | `Probabilitas Pembatalan Keseluruhan` tetap `37,04%` di ketiga level. | `Belum Diuji` |
| `CI-06` | Cek perubahan lebar interval | Lebar interval membesar berurutan: `90%` < `95%` < `99%`. | `Belum Diuji` |
| `CI-07` | Cek CI `City Hotel` (`95%`) | Tabel baris `City Hotel` menampilkan `41,38% – 42,07%`. | `Belum Diuji` |
| `CI-08` | Cek CI `Resort Hotel` (`95%`) | Tabel baris `Resort Hotel` menampilkan `27,33% – 28,20%`. | `Belum Diuji` |
| `CI-09` | Ubah filter global (mis. `customer_type = Group`) | Nilai CI diperbarui dan lebih lebar karena `n` lebih kecil. | `Belum Diuji` |
| `CI-10` | Aktifkan filter `is_canceled = 1` | `IsCanceledIgnoredNotice` muncul dan CI tidak terfilter oleh `is_canceled`. | `Belum Diuji` |
| `CI-11` | Cek sampel kecil / kosong | Pada `market_segment = Undefined` ($n=2$), CI sah `34,24% – 100,00%`; pada `lead_time_min = 999` (+ Enter), `EmptyState` muncul. | `Belum Diuji` |
| `CI-12` | Klik `Atur Ulang Filter` | Kondisi kembali ke awal (`n = 119.390`, `36,77% – 37,32%`). | `Belum Diuji` |
| `CI-13` | Cek Network & Console | Hanya `GET /api/v1/probability` yang dipanggil saat mengganti CI; tidak ada error tak terduga. | `Belum Diuji` |

---

## 14. Referensi

- [00 — Panduan Umum Pengujian Aplikasi](./00-panduan-pengujian.md)
- [02 — Panduan Pengujian Analisis Probabilitas](./02-analisis-probabilitas.md)
- [06 — Metodologi Statistik](../06-statistical-methodology.md)
- [10 — Kontrak API (v1.1)](../10-API-contract.md)
- [02 — Statistik Deskriptif dan Probabilitas (Referensi Wilson CI)](../referensi-statistik/02-statistik-deskriptif-dan-probabilitas.md)
