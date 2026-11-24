# 02 — Statistik Deskriptif dan Probabilitas

Dokumen ini membahas konsep, rumus matematis, contoh perhitungan aktual, serta implementasi backend untuk **statistik deskriptif** (numerik dan kategorikal), **probabilitas empiris pembatalan**, dan **Wilson Score Confidence Interval** pada proyek **Hotel Booking Cancellation Analyzer**. Seluruh perhitungan statistik dilakukan oleh backend Python sebagai satu-satunya sumber kebenaran (*single source of truth*); frontend hanya menampilkan hasil yang dikirim API.

---

## Bagian A — Statistik Deskriptif Numerik

Statistik deskriptif numerik merangkum karakteristik distribusi variabel kuantitatif (seperti `lead_time`, `adr`, dan `total_of_special_requests`). Pada backend ([descriptive.py](../../backend/app/services/descriptive.py)), seluruh fungsi deskriptif mengonversi nilai ke tipe numerik, membuang nilai hilang (*missing values*) per variabel (*complete-case*), dan mengembalikan `available: false` jika jumlah observasi valid $n = 0$.

### 1. Mean (Rata-Rata Hitung)

- **Definisi:** Jumlah seluruh nilai observasi valid dibagi dengan banyaknya observasi valid.
- **Rumus:**
  $$\bar{x} = \frac{1}{n} \sum_{i=1}^{n} x_i$$
- **Keterangan Simbol:** $\bar{x}$ = rata-rata sampel; $x_i$ = nilai observasi valid ke-$i$; $n$ = jumlah observasi non-missing (`sample_size`).
- **Interpretasi & Kapan Berguna:** Menggambarkan pusat keseimbangan distribusi data. Berguna ketika distribusi relatif simetris, namun **sensitif terhadap nilai ekstrem (*outliers*)** atau kemencengan (*skewness*).
- **Implementasi Aktual:** `float(valid.mean())` di `summarize_numeric()`.

### 2. Median (Nilai Tengah)

- **Definisi:** Nilai yang membagi data terurut menjadi dua bagian sama besar (50% di bawah median dan 50% di atas median).
- **Rumus:** Untuk data terurut $x_{(1)} \le x_{(2)} \le \dots \le x_{(n)}$:
  $$\text{Median} = \begin{cases} x_{\left(\frac{n+1}{2}\right)}, & \text{jika } n \text{ ganjil} \\ \frac{x_{(n/2)} + x_{(n/2 + 1)}}{2}, & \text{jika } n \text{ genap} \end{cases}$$
- **Keterangan Simbol:** $x_{(k)}$ = statistik tatanan (*order statistic*) ke-$k$; $n$ = jumlah observasi valid.
- **Interpretasi & Kapan Berguna:** Ukuran pemusatan yang **tahan terhadap nilai ekstrem (*robust*)**. Sangat berguna untuk variabel berdistribusi miring ke kanan (*right-skewed*) seperti `lead_time`.
- **Implementasi Aktual:** `float(valid.median())` di `summarize_numeric()`.

### 3. Minimum dan Maximum

- **Definisi:** Nilai terkecil ($x_{\min} = x_{(1)}$) dan nilai terbesar ($x_{\max} = x_{(n)}$) dalam observasi valid.
- **Interpretasi & Kapan Berguna:** Menunjukkan rentang ekstrem data dan membantu mendeteksi anomali domain (misalnya `adr < 0` atau `lead_time = 737` hari).
- **Implementasi Aktual:** `float(valid.min())` dan `float(valid.max())` di `summarize_numeric()`.

### 4. Kuartil Pertama ($Q_1$), Kuartil Ketiga ($Q_3$), dan *Quantile*

- **Definisi:** *Quantile* pada proporsi $q \in [0, 1]$ adalah titik nilai di mana proporsi $q$ dari observasi berada di bawah atau sama dengan nilai tersebut. $Q_1$ adalah kuartil bawah ($q = 0{,}25$, persentil ke-25) dan $Q_3$ adalah kuartil atas ($q = 0{,}75$, persentil ke-75).
- **Interpretasi & Kapan Berguna:** Menggambarkan batas bawah dan atas dari **50% data bagian tengah** tanpa terpengaruh oleh 25% nilai terendah maupun 25% nilai tertinggi.
- **Implementasi Aktual:** Dihitung menggunakan interpolasi linear standar NumPy melalui `np.quantile(valid, 0.25)` untuk $Q_1$ dan `np.quantile(valid, 0.75)` untuk $Q_3$.

### 5. Interquartile Range (IQR)

- **Definisi:** Jarak antara kuartil ketiga ($Q_3$) dan kuartil pertama ($Q_1$) yang mengukur sebaran 50% data di tengah distribusi.
- **Rumus:**
  $$\text{IQR} = Q_3 - Q_1$$
- **Keterangan Simbol:** $Q_3$ = kuartil ke-3 (persentil ke-75); $Q_1$ = kuartil ke-1 (persentil ke-25).
- **Interpretasi & Kapan Berguna:** Ukuran penyebaran yang **robust terhadap outlier**, sehingga berpasangan secara ideal dengan median untuk data miring (*skewed*).
- **Implementasi Aktual:** `q3 - q1` di `summarize_numeric()` (dan juga di `_group_quartiles()` pada [hypothesis.py](../../backend/app/services/hypothesis.py)).

### 6. Sample Standard Deviation (`ddof=1`)

- **Definisi:** Akar kuadrat dari varians sampel yang mengukur rata-rata simpangan observasi terhadap mean.
- **Rumus:**
  $$s = \sqrt{\frac{1}{n - 1} \sum_{i=1}^{n} (x_i - \bar{x})^2}$$
- **Keterangan Simbol:** $s$ = simpangan baku sampel; $x_i$ = observasi ke-$i$; $\bar{x}$ = rata-rata sampel; $n - 1$ = derajat kebebasan (*degrees of freedom*, sesuai `ddof=1` / koreksi Bessel).
- **Interpretasi & Kapan Berguna:** Mengukur sebaran data dalam satuan asli variabel (misalnya hari untuk `lead_time`). Penggunaan `ddof=1` memberikan estimasi varians yang tak bias (*unbiased*) bagi sampel; jika $n = 1$, kode mengembalikan `0.0` secara aman.
- **Implementasi Aktual:** `float(valid.std(ddof=1)) if n > 1 else 0.0` di `summarize_numeric()`, dengan field eksplisit `"ddof": 1`.

### 7. Histogram dan *Binning*

- **Definisi:** Representasi distribusi frekuensi data numerik dengan membagi rentang nilai dari minimum hingga maksimum ke dalam $k$ interval (*bins*) berlebar sama.
- **Rumus Lebar Bin:**
  $$w = \frac{x_{\max} - x_{\min}}{k}$$
- **Keterangan Simbol:** $w$ = lebar setiap bin; $k$ = jumlah bin (`bins`, parameter API antara `5` dan `100`, default `20`).
- **Interpretasi & Kapan Berguna:** Memvisualisasikan bentuk distribusi (simetris, miring kanan/kiri, atau multimodal).
- **Implementasi Aktual:** `compute_numeric_histogram()` memanggil `np.histogram(valid, bins=bins)` dan mengembalikan daftar `bin_start`, `bin_end`, dan `count`.

---

## Bagian B — Statistik Deskriptif Kategorikal

Untuk variabel kategorikal (seperti `hotel`, `customer_type`, `deposit_type`, `market_segment`), ringkasan distribusi dihitung oleh `summarize_categorical()` di [descriptive.py](../../backend/app/services/descriptive.py).

- **Frekuensi Absolut (*Frequency* / `count`):** Jumlah baris observasi valid yang masuk ke dalam kategori $c$: $n_c$.
- **Proporsi / Frekuensi Relatif (*Proportion* / `percentage`):** Bagian kategori terhadap total observasi valid $n$:
  $$p_c = \frac{n_c}{n}, \qquad \text{Persentase}_c = \frac{n_c}{n} \times 100\%$$
- **Perbedaan Frekuensi Absolut vs Relatif:** Frekuensi absolut (`count`) memberi tahu skala volume pemesanan (misalnya `City Hotel` memiliki `79.330` pemesanan dibanding `Resort Hotel` `40.060`), sedangkan frekuensi relatif (`percentage`) menormalkan skala menjadi proporsi (`66,45%` vs `33,55%`) sehingga komposisi antarfilter dengan ukuran sampel berbeda dapat dibandingkan secara adil.
- **Cara Membaca Hasil:** Backend mengurutkan kategori dari frekuensi terbanyak ke tersedikit (`value_counts(dropna=True)`). Pembaca perlu memeriksa `sample_size` ($n$) dan `missing_count` sebelum membandingkan persentase kategori, terutama saat filter aktif memperkecil ukuran sampel.

---

## Bagian C — Probabilitas Empiris Pembatalan

Probabilitas empiris pembatalan adalah proporsi kejadian pembatalan (`is_canceled = 1`) yang diamati secara langsung dalam kelompok atau populasi dataset tertentu.

- **Rumus:**
  $$\hat{p} = \frac{x}{n}$$
- **Keterangan Simbol:**
  - $\hat{p}$ (*p-hat*): estimasi probabilitas empiris pembatalan (proporsi sampel).
  - $x$: jumlah reservasi dengan status `is_canceled = 1` (*successes* dalam terminologi distribusi binomial).
  - $n$: jumlah total observasi valid (*trials*) pada kelompok atau populasi yang dianalisis.

### Contoh Perhitungan Aktual Probabilitas Empiris

1. **Konteks & Tujuan:** Menghitung tingkat pembatalan empiris secara keseluruhan (*overall*) dan per jenis hotel (`hotel`) pada dataset penuh.
2. **Data Input Aktual:**
   - **Overall:** $x = 44.224$, $n = 119.390$.
   - **City Hotel:** $x = 33.102$, $n = 79.330$.
   - **Resort Hotel:** $x = 11.122$, $n = 40.060$.
3. **Rumus:** $\hat{p} = \frac{x}{n}$.
4. **Definisi Simbol:** $x$ = jumlah reservasi dibatalkan (`is_canceled = 1`); $n$ = total reservasi pada kelompok tersebut.
5. **Substitusi Angka & Hasil:**
   - **Overall:** $\hat{p}_{\text{overall}} = \frac{44.224}{119.390} \approx 0{,}370416$ (**37,0416%** atau **37,04%**).
   - **City Hotel:** $\hat{p}_{\text{city}} = \frac{33.102}{79.330} \approx 0{,}417270$ (**41,7270%**).
   - **Resort Hotel:** $\hat{p}_{\text{resort}} = \frac{11.122}{40.060} \approx 0{,}277634$ (**27,7634%**).
6. **Interpretasi:** Dalam catatan historis dataset ini, sekitar 37,04% dari seluruh pemesanan berakhir dibatalkan; `City Hotel` memiliki proporsi pembatalan historis lebih tinggi (41,73%) dibandingkan `Resort Hotel` (27,76%).
7. **Keterbatasan:** Probabilitas empiris ini **adalah proporsi kejadian dalam dataset historis yang dianalisis (2015–2017)**, **bukan jaminan atau ramalan probabilitas pasti** bagi setiap reservasi baru di masa depan, dan tidak membuktikan bahwa jenis hotel *menyebabkan* pembatalan.

---

## Bagian D — Wilson Score Confidence Interval

### 1. Pengertian dan Alasan Pemilihan Wilson Score

*Confidence Interval* (CI / interval kepercayaan) memberikan rentang nilai yang wajar bagi proporsi populasi yang sebenarnya berdasarkan data sampel, sekaligus menggambarkan tingkat ketidakpastian estimasi akibat ukuran sampel.

Proyek ini memilih **Wilson Score Interval** dibandingkan pendekatan normal sederhana (*Wald interval*: $\hat{p} \pm z\sqrt{\hat{p}(1-\hat{p})/n}$) karena:
- Interval Wald dapat menghasilkan batas di luar $[0, 1]$ (negatif atau $> 100\%$) ketika $\hat{p}$ mendekati $0$ atau $1$, atau ketika ukuran sampel subkelompok kecil.
- **Wilson Score Interval** selalu menjaga batas bawah dan batas atas di dalam $[0, 1]$ dan memiliki cakupan probabilitas (*coverage probability*) yang jauh lebih akurat untuk proporsi kecil maupun sampel kecil/menengah (seperti kategori langka `Undefined` atau subkelompok hasil filter).

### 2. Rumus Wilson Lengkap dan Definisi Simbol

$$\text{CI}_{\text{Wilson}} = \frac{\hat{p} + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat{p}(1 - \hat{p})}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}}$$

- $\hat{p} = x / n$: proporsi empiris sampel.
- $n$: jumlah observasi valid (*trials*).
- $\alpha = 1 - \text{confidence\_level}$: tingkat galat tipe I komplemen dari tingkat kepercayaan.
- $z = \Phi^{-1}\left(1 - \frac{\alpha}{2}\right)$: kuantil distribusi normal standar dua arah.

**Hubungan Tingkat Kepercayaan (`confidence_level`) dan $z$:**

| `confidence_level` | $\alpha$ | Nilai Kritis $z$ | Dampak pada Lebar Interval |
| :---: | :---: | :---: | :--- |
| **90%** (`0.90`) | `0.10` | $\approx 1{,}6449$ | Interval paling sempit (presisi tampak lebih tinggi, tingkat keyakinan lebih rendah). |
| **95%** (`0.95`, *default*) | `0.05` | $\approx 1{,}9600$ | Standar keseimbangan proyek antara presisi dan keyakinan. |
| **99%** (`0.99`) | `0.01` | $\approx 2{,}5758$ | Interval paling lebar (keyakinan lebih tinggi, rentang estimasi lebih lebar). |

### 3. Implementasi `statsmodels` dan Penanganan `trials == 0`

Di [probability.py](../../backend/app/services/probability.py), fungsi `compute_wilson_ci()` menggunakan:
```python
proportion_confint(count=successes, nobs=trials, alpha=1.0 - confidence_level, method="wilson")
```
Apabila filter menghasilkan kelompok kosong (`trials == 0`), fungsi **tidak** mengembalikan batas nol yang menyesatkan, melainkan mengembalikan:
`available: false`, `proportion: null`, `ci_lower: null`, `ci_upper: null`, dan `warning: "Sample size n=0; proportion and confidence interval are unavailable."`.

### 4. Contoh Perhitungan Aktual Wilson 95% CI

1. **Konteks & Tujuan:** Menghitung interval kepercayaan Wilson 95% untuk tingkat pembatalan keseluruhan (*overall*) dan per `hotel`.
2. **Data Input Aktual:**
   - Overall: $x = 44.224$, $n = 119.390$, $\hat{p} \approx 0{,}370416$, `confidence_level = 0.95` ($z \approx 1{,}959964$).
   - City Hotel: $x = 33.102$, $n = 79.330$, $\hat{p} \approx 0{,}417270$.
   - Resort Hotel: $x = 11.122$, $n = 40.060$, $\hat{p} \approx 0{,}277634$.
3. **Rumus:** Rumus Wilson Score di atas.
4. **Definisi Simbol:** $\hat{p}$ = proporsi sampel; $n$ = total *trials*; $z \approx 1{,}959964$ untuk 95% CI.
5. **Substitusi Angka (Contoh Overall):**
   - $z^2 = (1{,}959964)^2 \approx 3{,}841459$
   - Penyebut: $1 + \frac{3{,}841459}{119.390} \approx 1{,}000032$
   - Pusat tergeser: $\frac{0{,}370416 + \frac{3{,}841459}{2 \times 119.390}}{1{,}000032} \approx \frac{0{,}370416 + 0{,}000016}{1{,}000032} \approx 0{,}370420$
   - Setengah lebar (*margin*): $\frac{1{,}959964 \times \sqrt{\frac{0{,}370416(1 - 0{,}370416)}{119.390} + \frac{3{,}841459}{4 \times 119.390^2}}}{1{,}000032} \approx 0{,}002739$
   - Batas bawah: $0{,}370420 - 0{,}002739 = 0{,}367681$ (**36,7681%**)
   - Batas atas: $0{,}370420 + 0{,}002739 = 0{,}373160$ (**37,3160%**)
6. **Hasil Perhitungan Lengkap (Terverifikasi dari [sensitivity_analysis_phase02.json](../../backend/data/reports/sensitivity_analysis_phase02.json)):**
   - **Overall:** **37,0416%** — 95% CI: **36,7681% – 37,3160%** (`0.367681` – `0.373160`).
   - **City Hotel:** **41,7270%** — 95% CI: **41,3842% – 42,0705%** (`0.413842` – `0.420705`).
   - **Resort Hotel:** **27,7634%** — 95% CI: **27,3270% – 28,2040%** (`0.273270` – `0.282040`).
7. **Interpretasi Statistik yang Benar:** Dengan prosedur konstruksi 95% CI, rentang **36,77% hingga 37,32%** merupakan estimasi interval yang wajar untuk proporsi pembatalan sebenarnya pada populasi konseptual yang diwakili oleh proses pencatatan data ini. **Jangan** mengartikannya sebagai "ada peluang 95% bahwa satu tamu berikutnya akan batal di rentang tersebut", karena CI mengukur ketidakpastian parameter proporsi, bukan variasi individu.
8. **Keterbatasan:** Karena dataset mengandung 31.994 baris duplikat eksak yang berpotensi melanggar asumsi independensi sampel, lebar interval pada dataset penuh tampak sangat sempit ($\pm 0{,}27$ poin persentase) dan dapat sedikit *overconfident*.

---

## Bagian E — Contoh Statistik Deskriptif Aktual (`lead_time`)

1. **Konteks & Tujuan:** Menggambarkan distribusi waktu tunggu pemesanan hingga tanggal kedatangan (`lead_time`, dalam satuan **hari**) pada dataset penuh.
2. **Data Input Aktual:** Kolom `lead_time` pada `hotel_bookings.csv` ($n = 119.390$, `missing_count = 0`).
3. **Rumus:** $\bar{x} = \frac{1}{n}\sum x_i$, $s = \sqrt{\frac{1}{n-1}\sum (x_i - \bar{x})^2}$, $\text{IQR} = Q_3 - Q_1$.
4. **Definisi Simbol:** $Q_1$ = kuartil ke-1 (25%); $Q_3$ = kuartil ke-3 (75%); $s$ = simpangan baku sampel (`ddof=1`).
5. **Substitusi & Hasil Aktual (Terverifikasi via `summarize_numeric`):**
   - $n = 119.390$
   - **Mean:** `104,0114` hari
   - **Median:** `69` hari (`69.0`)
   - **Sample Standard Deviation (`ddof=1`):** `106,8631` hari
   - **Minimum:** `0` hari | **Maximum:** `737` hari
   - **Q1:** `18` hari | **Q3:** `160` hari
   - **IQR:** $Q_3 - Q_1 = 160 - 18 = \mathbf{142}$ hari
6. **Mengapa Mean (`104,01`) Jauh Lebih Besar dari Median (`69`)?**
   Distribusi `lead_time` **miring ke kanan (*positively skewed / right-skewed*)**: separuh pemesanan dilakukan dalam $\le 69$ hari sebelum kedatangan, namun terdapat sejumlah pemesanan dengan waktu tunggu sangat panjang (hingga 737 hari, atau lebih dari 2 tahun) yang menarik nilai mean ke atas serta membuat simpangan baku (`106,86`) lebih besar daripada mean. Oleh karena itu, **median (69 hari) dan IQR (142 hari)** lebih representatif untuk menggambarkan tipikal `lead_time` dibanding mean saja.
7. **Keterbatasan:** Ringkasan ini masih menggabungkan `is_canceled = 0` dan `is_canceled = 1`; perbandingan antar kedua kelas hasil dibahas pada Dokumen 04 (Mann–Whitney U).

---

## Bagian F — Panduan Membaca Hasil di Aplikasi

1. **KPI dan Statistik Overview (`/` — [OverviewPanel](../../frontend/src/features/overview/components/overview-panel.tsx)):**
   Menampilkan total observasi sesuai filter aktif, jumlah & persentase pembatalan (`is_canceled=1`), jumlah tidak dibatalkan (`is_canceled=0`), rincian per hotel, rentang tanggal kedatangan, dan penghitung anomali (`negative_adr_count`, `zero_total_guests_count`, `exact_duplicate_extra_rows`).
2. **Analisis Probabilitas & Wilson CI (`/probabilitas` — [ProbabilityPanel](../../frontend/src/features/probability/components/probability-panel.tsx)):**
   Menampilkan probabilitas empiris keseluruhan (`overall`) beserta batas bawah–atas Wilson CI (`ci_lower`–`ci_upper`), diikuti rincian per kelompok sesuai pilihan `group_by`:
   - **Variabel utama penelitian:** `hotel`, `customer_type`.
   - **Variabel eksploratif:** `deposit_type`, `market_segment`.
   Kelompok diurutkan berdasarkan jumlah *trials* terbesar ke terkecil. Perhatikan lebar interval: kategori dengan `trials` kecil (seperti `market_segment = "Undefined"`, $n = 2$) akan memiliki interval kepercayaan sangat lebar.
3. **Pengaruh Filter terhadap Jumlah Sampel:**
   Semua panel menggunakan layanan filter bersama (`apply_filters`) dan menampilkan `sample_size` aktual hasil filter. Jika kombinasi filter terlalu sempit hingga $n = 0$, backend mengembalikan status `available: false` dan frontend menampilkan *empty state* alih-alih angka nol semu.
4. **Perilaku Filter `is_canceled` dan `IsCanceledIgnoredNotice`:**
   Pada modul **Probabilitas**, **Uji Hipotesis**, dan **Analisis Lead Time**, perbandingan membutuhkan kedua kelas hasil (`is_canceled = 0` dan `is_canceled = 1`).
   - Di **backend**, jika parameter `is_canceled` dikirim ke endpoint tersebut (`allow_is_canceled=False`), API menolak dengan `HTTP 400`.
   - Di **frontend**, apabila pengguna sebelumnya mengaktifkan filter `is_canceled` (misalnya dari halaman Overview atau Eksplorasi Dataset) lalu berpindah ke halaman Probabilitas, Uji Hipotesis, atau Analisis Lead Time, aplikasi secara otomatis tidak menyertakan `is_canceled` dalam request analisis tersebut dan menampilkan komponen peringatan [IsCanceledIgnoredNotice](../../frontend/src/components/shared/states.tsx#L116-L135) (*"Filter `is_canceled` Dinonaktifkan pada Modul Ini"*).

---

## Pemetaan Implementasi Python

| Fungsi Backend | File Implementasi | Perilaku Teknis Utama | Unit Test Terkait |
| :--- | :--- | :--- | :--- |
| `summarize_numeric` | [descriptive.py](../../backend/app/services/descriptive.py#L11-L56) | Konversi numerik, dropna (*complete-case*), `np.quantile` (`0.25`, `0.75`), `std(ddof=1)`, aman saat $n=0$. | [test_descriptive.py](../../backend/tests/test_descriptive.py) |
| `summarize_categorical` | [descriptive.py](../../backend/app/services/descriptive.py#L59-L82) | Dropna, `value_counts`, frekuensi absolut & persentase relatif terhadap `sample_size`. | [test_descriptive.py](../../backend/tests/test_descriptive.py) |
| `compute_numeric_histogram` | [descriptive.py](../../backend/app/services/descriptive.py#L141-L154) | Dropna lalu `np.histogram(valid, bins=bins)` (default 20 bin, validasi API 5–100). | [test_api.py](../../backend/tests/test_api.py) |
| `compute_wilson_ci` | [probability.py](../../backend/app/services/probability.py#L17-L62) | `proportion_confint(..., method="wilson")` dari `statsmodels`; menangani `trials == 0` secara eksplisit (`available=False`). | [test_probability.py](../../backend/tests/test_probability.py) |
| `compute_cancellation_probabilities` | [probability.py](../../backend/app/services/probability.py#L65-L112) | Memblokir `LEAKAGE_COLUMNS` & `is_canceled` sebagai `group_by`, dropna *complete-case*, menghitung CI keseluruhan & per grup. | [test_probability.py](../../backend/tests/test_probability.py) |
