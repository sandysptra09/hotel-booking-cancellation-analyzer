# 01 — Landasan Metodologi dan Data

Dokumen ini menjelaskan fondasi metodologis, karakteristik dataset, keputusan *preprocessing* (prapemrosesan data), serta batasan inferensi pada proyek **Hotel Booking Cancellation Analyzer**. Seluruh penjelasan disusun berdasarkan spesifikasi proyek dan implementasi aktual di backend agar dapat dipahami baik oleh anggota tim teknis maupun non-programmer.

---

## 1. Pendahuluan dan Karakteristik Studi Observasional

**Hotel Booking Cancellation Analyzer** adalah aplikasi analisis statistik terhadap data historis pemesanan (*booking*) hotel. Dari sudut pandang metodologi penelitian, proyek ini merupakan **studi observasional retrospektif** (*retrospective observational study*), yaitu penelitian yang mengamati dan menganalisis catatan kejadian yang telah terjadi di masa lalu tanpa adanya intervensi, perlakuan (*treatment*), atau pengacakan (*randomization*) oleh peneliti.

Implikasi utama dari desain observasional ini adalah:
- Peneliti tidak mengatur kondisi pemesanan (misalnya, peneliti tidak secara acak menugaskan tamu tertentu untuk memesan melalui agen perjalanan daring atau memilih tipe deposit tertentu).
- Pola yang ditemukan menunjukkan **asosiasi statistik** (*statistical association*) antarvariabel dalam data historis, bukan hubungan sebab-akibat (*causation*).
- Variabel lain yang tidak tercatat dalam dataset—seperti perubahan kebijakan harga hotel, kondisi ekonomi makro, cuaca, atau promosi musiman—dapat berperan sebagai **faktor perancu** (*confounding variables*).

---

## 2. Unit Analisis, Definisi Target `is_canceled`, dan Cakupan Dataset

### 2.1 Unit Analisis dan Variabel Target

- **Unit analisis:** Satu baris observasi dalam berkas CSV merepresentasikan **satu catatan transaksi pemesanan hotel** (*hotel booking record*).
- **Variabel target (hasil / *outcome*):** `is_canceled`, yaitu variabel biner dengan definisi baku:
  - `1` = reservasi **dibatalkan** (*canceled*).
  - `0` = reservasi **tidak dibatalkan** (*not canceled*).

Pada implementasi backend ([loader.py](../../backend/app/data/loader.py)), validasi pemuatan data memastikan bahwa kolom `is_canceled` tidak boleh memiliki nilai hilang (*missing values*) dan seluruh nilainya harus berupa bilangan bulat biner `{0, 1}`. Jika aturan ini dilanggar, sistem menolak pemuatan data dengan `DatasetValidationError`.

### 2.2 Cakupan Dataset Historis vs Populasi Konseptual

Penting untuk membedakan antara **dataset historis yang dianalisis** dan **populasi konseptual penelitian**:

| Aspek | Dataset Historis Aktual | Populasi Konseptual |
| :--- | :--- | :--- |
| **Cakupan** | **119.390** catatan reservasi dari dua properti hotel di Portugal (`City Hotel` dan `Resort Hotel`). | Seluruh transaksi pemesanan hotel secara umum (atau di luar dua properti dan periode tersebut). |
| **Periode Kedatangan** | **2015-07-01** hingga **2017-08-31** (`arrival_date_year`, `arrival_date_month`, `arrival_date_day_of_month`). | Periode waktu di luar rentang 2015–2017, termasuk kondisi industri perhotelan pasca-2017. |
| **Distribusi Target** | `is_canceled = 1`: **44.224** (**37,04%**); `is_canceled = 0`: **75.166** (**62,96%**). | Proporsi pembatalan aktual di hotel lain atau periode lain dapat berbeda jauh. |
| **Representasi** | Data historis operasional dari sistem *Property Management System* (PMS) dua hotel tersebut, **bukan sampel acak** (*random sample*) yang mewakili seluruh industri perhotelan global. | Generalisasi ke hotel lain memerlukan kehati-hatian dan tidak boleh diklaim secara otomatis tanpa bukti tambahan. |

---

## 3. Struktur Dataset: 31 Variabel Publikasi vs 32 Kolom CSV Aktual

Dataset sumber (`backend/data/raw/hotel_bookings.csv`) berasal dari kumpulan data *Hotel Booking Demand* yang dipublikasikan oleh Antonio et al. (2019; DOI: `10.1016/j.dib.2018.11.126`, tersedia pula melalui repositori Kaggle *hotel-booking-demand*).

Salah satu detail penting yang sering membingungkan pembaca adalah perbedaan jumlah kolom:
- Dalam artikel publikasi awal, dataset dideskripsikan memiliki **31 variabel** karena data `City Hotel` dan `Resort Hotel` awalnya dipisahkan menjadi dua tabel berbeda.
- Pada berkas CSV gabungan yang digunakan dalam proyek ini (`hotel_bookings.csv`), kedua subset hotel digabungkan menjadi satu file dengan menambahkan kolom `hotel` (`City Hotel` atau `Resort Hotel`), sehingga jumlah kolom aktual menjadi **32 kolom** (terverifikasi dalam [data_manifest.json](../../backend/data/reports/data_manifest.json) dan [data-quality-report.md](../../backend/data/reports/data-quality-report.md)).

### Dampak dan Implementasi
Backend tidak pernah men-*hardcode* asumsi 31 kolom. Sebaliknya, `load_dataset()` membaca seluruh 32 kolom secara dinamis dan memverifikasi keberadaan kolom wajib minimum. Perbedaan `31` vs `32` juga dicatat secara eksplisit dalam [docs/04-data-dictionary.md](../04-data-dictionary.md).

---

## 4. Perbedaan Kolom Wajib MVP, Variabel Analisis Utama, dan Variabel Eksploratif

Dalam proyek ini, tidak semua 32 kolom diperlakukan sama. Pembagian peran variabel dirancang agar fokus analisis tetap terjaga dan meminimalkan risiko *data dredging* (mencari-cari signifikansi tanpa dasar desain):

| Kategori Peran | Daftar Variabel | Tujuan & Implementasi Aktual di Backend |
| :--- | :--- | :--- |
| **Kolom Wajib MVP** (`REQUIRED_MVP_COLUMNS`) | `is_canceled`, `hotel`, `lead_time`, `customer_type`, `deposit_type`, `market_segment` | Enam kolom minimum yang **wajib ada** agar berkas CSV lolos validasi di `load_dataset()` ([loader.py](../../backend/app/data/loader.py)). |
| **Variabel Analisis Utama (Konfirmatori)** | `hotel` (Chi-Square), `customer_type` (Chi-Square), `lead_time` (Mann–Whitney U) | Variabel yang diuji untuk menjawab pertanyaan penelitian utama dan menjadi komponen inti pada analisis sensitivitas duplikasi ([hypothesis.py](../../backend/app/services/hypothesis.py), [sensitivity.py](../../backend/app/services/sensitivity.py)). |
| **Variabel Eksploratif** (`EXPLORATORY_VARIABLES`) | `deposit_type`, `market_segment` (untuk uji Chi-Square); serta `adr`, `total_of_special_requests` (untuk ringkasan distribusi di `/api/v1/distributions`) | Ditandai secara eksplisit dengan flag `is_exploratory: true` pada respons uji Chi-Square agar pembaca menafsirkan hasilnya secara lebih hati-hati karena tidak tergolong uji konfirmatori awal. |
| **Variabel Dikecualikan (*Data Leakage*)** (`LEAKAGE_COLUMNS`) | `reservation_status`, `reservation_status_date` | Dilarang digunakan sebagai prediktor atau variabel pengelompokan pada seluruh layanan probabilitas dan uji hipotesis. |

---

## 5. *Missing Values* dan Strategi Penanganannya

### 5.1 Konsep dan Temuan Aktual

*Missing values* (nilai hilang) terjadi ketika suatu sel tidak memiliki nilai valid atau berisi penanda teks kosong/non-standar. Pada CSV mentah, nilai hilang muncul sebagai token teks literal `"NA"` atau `"NULL"`.

Hasil pemeriksaan kualitas data pada **119.390 baris** menunjukkan bahwa **28 dari 32 kolom tidak memiliki missing values sama sekali** (termasuk seluruh 6 kolom wajib MVP). Hanya empat kolom berikut yang mengandung *missing values*:

| Kolom | Jumlah Missing | Persentase | Token Asli | Penjelasan Kontekstual |
| :--- | :---: | :---: | :---: | :--- |
| `children` | 4 | 0,0034% | `"NA"` | Jumlah anak tidak tercatat pada 4 baris. |
| `country` | 488 | 0,4087% | `"NULL"` | Kode negara asal tamu tidak tercatat. |
| `agent` | 16.340 | 13,6862% | `"NULL"` | Umumnya merepresentasikan pemesanan tanpa agen perjalanan. |
| `company` | 112.593 | 94,3069% | `"NULL"` | Mayoritas pemesanan bersifat non-korporat sehingga tidak memiliki ID perusahaan. |

### 5.2 Strategi Penanganan dan Implementasi

1. **Normalisasi saat pemuatan:** `load_dataset()` menggunakan daftar `MISSING_TOKENS = ["", "NA", "N/A", "NULL", "null", "NaN", "nan", "None"]` dengan `keep_default_na=False` agar token literal tersebut dinormalisasi menjadi `NaN`/`NA` standar tanpa salah mengartikan string valid lain.
2. **Tanpa imputasi global:** Proyek **tidak melakukan imputasi** (pengisian nilai tebakan seperti mean/modus) pada data mentah karena imputasi dapat mengubah distribusi asli atau menciptakan asumsi artifisial, terutama untuk kolom dengan proporsi hilang besar seperti `company` (94,31%).
3. ***Complete-case analysis* per analisis:** Setiap layanan statistik (`summarize_numeric`, `summarize_categorical`, `compute_cancellation_probabilities`, `compute_chi_square`, `compute_mann_whitney`) hanya mengecualikan baris yang memiliki nilai hilang pada variabel yang sedang dianalisis saat itu (`dropna`), serta melaporkan jumlah baris yang dikecualikan melalui field `excluded_missing_count`.

**Dampak & Keterbatasan:** Pada 6 kolom wajib MVP (`is_canceled`, `hotel`, `lead_time`, `customer_type`, `deposit_type`, `market_segment`), `excluded_missing_count` bernilai `0` pada dataset penuh. Namun, bila analisis diperluas ke `country` atau `children`, hasil hanya berlaku untuk observasi lengkap pada variabel tersebut.

---

## 6. Anomali Data dan Kebijakan Mempertahankan Data Mentah

Selama audit kualitas data ([data-quality-report.md](../../backend/data/reports/data-quality-report.md)) dan melalui fungsi `summarize_anomalies()` di [descriptive.py](../../backend/app/services/descriptive.py), ditemukan beberapa kondisi anomali domain:

| Anomali Domain | Jumlah Baris | Penjelasan & Kebijakan Proyek |
| :--- | :---: | :--- |
| **Tarif harian negatif (`adr < 0`)** | 1 | Nilai minimum `adr = -6,38` (maksimum `5400,0`). Dipertahankan pada dataset inti dan dihitung sebagai indikator kualitas data; `adr` hanya dipakai sebagai variabel distribusi sekunder, bukan target utama. |
| **Total tamu nol (`adults + children + babies == 0`)** | 180 | Pemesanan tercatat memiliki 0 tamu. Dipertahankan agar tidak memodifikasi data mentah secara sepihak, namun dilaporkan secara transparan pada metadata dan ringkasan overview. |
| **Kategori `"Undefined"`** | `market_segment` (2), `distribution_channel` (5), `meal` (1.169) | Nilai string `"Undefined"` merupakan kategori resmi dalam sistem pencatatan asal, **bukan** *missing value*. Nilai ini dipertahankan agar kategori tidak digabung diam-diam demi mengubah signifikansi uji statistik. |

**Kebijakan utama:** Berkas CSV mentah (`backend/data/raw/hotel_bookings.csv`) bersifat **read-only** dan tidak pernah ditimpa atau dimodifikasi oleh aplikasi. Seluruh penyaringan (*filtering*) dan perhitungan bekerja di atas salinan data di memori.

---

## 7. *Data Leakage*: Pengecualian `reservation_status` dan `reservation_status_date`

### 7.1 Definisi *Data Leakage*

*Data leakage* (kebocoran data) terjadi apabila informasi yang berasal dari **hasil akhir (*outcome*)** atau baru diketahui **setelah hasil terjadi** ikut dimasukkan sebagai variabel penjelas (*explanatory variable* / prediktor). Memasukkan variabel semacam ini menghasilkan asosiasi atau akurasi semu yang tidak berguna secara analitis.

### 7.2 Bukti Empiris pada Dataset

Berdasarkan verifikasi pada [data-quality-report.md](../../backend/data/reports/data-quality-report.md):
- `reservation_status = "Check-Out"` berjumlah **75.166** baris — tepat sama dengan jumlah `is_canceled = 0` (**75.166**).
- `reservation_status = "Canceled"` (**43.017**) + `"No-Show"` (**1.207**) = **44.224** baris — tepat sama dengan jumlah `is_canceled = 1` (**44.224**).
- `reservation_status_date` mencatat tanggal penetapan status akhir tersebut, sehingga juga mengandung informasi pasca-kejadian (*post-outcome*).

### 7.3 Implementasi Pengamanan di Backend

1. Konstanta `LEAKAGE_COLUMNS = ("reservation_status", "reservation_status_date")` didefinisikan di [loader.py](../../backend/app/data/loader.py).
2. `get_explanatory_columns()` secara otomatis mengeluarkan `is_canceled` dan `LEAKAGE_COLUMNS`.
3. `compute_cancellation_probabilities()`, `compute_chi_square()`, dan `compute_mann_whitney()` menolak pemakaian kolom dalam `LEAKAGE_COLUMNS` dengan melempar `StatisticalCalculationError` (HTTP `422`).
4. Endpoint `/api/v1/dataset/metadata` menandai kedua kolom tersebut dengan `is_leakage: true`. Keduanya hanya diizinkan muncul sebagai informasi tabel mentah pada pratinjau dataset (`/api/v1/dataset`), bukan sebagai prediktor statistik.

---

## 8. *Exact Duplicates* dan Alasan Analisis Utama Mempertahankan Seluruh Baris

### 8.1 Definisi dan Fakta Aktual

*Exact duplicate rows* (baris duplikat persis) adalah baris yang memiliki nilai identik di seluruh 32 kolom. Pada dataset aktual:
- Total baris awal: **119.390** baris.
- Baris unik (*distinct*): **87.396** baris.
- Baris duplikat tambahan (`duplicated(keep="first")`): **31.994** baris (**26,80%** dari total dataset).

### 8.2 Mengapa Duplikat Dipertahankan pada Analisis Utama?

Dataset `hotel_bookings.csv` **tidak memiliki kolom ID reservasi unik** (*unique booking ID*). Akibatnya, baris yang identik di seluruh 32 kolom bisa merupakan:
1. **Pemesanan grup/rombongan atau pemesanan berulang yang sah** (misalnya beberapa kamar dipesan pada hari yang sama, agen yang sama, tarif yang sama, dan tanggal kedatangan yang sama), **atau**
2. **Duplikasi pencatatan teknis** (*logging duplicates*).

Karena tidak ada bukti deterministik untuk membedakan keduanya, menghapus 31.994 baris secara otomatis berisiko menghilangkan transaksi grup yang sah dan memicu bias seleksi (*selection bias*). Oleh sebab itu, proyek menetapkan:
- **Analisis utama** tetap menggunakan seluruh **119.390 baris**.
- **Analisis sensitivitas duplikasi** dijalankan secara terpisah melalui fungsi `get_temporary_deduplicated()` dan endpoint `/api/v1/sensitivity/duplicates` untuk membandingkan hasil dataset penuh (`119.390`) dengan salinan terdeduplikasi sementara (`87.396`) tanpa memodifikasi data mentah.

**Dampak & Keterbatasan:** Keberadaan duplikat eksak dapat melanggar asumsi **independensi observasi** (*independence of observations*) pada uji Chi-Square maupun Mann–Whitney U serta memperbesar ukuran sampel sehingga statistik uji tampak lebih ekstrem. Pembahasan perbandingan lengkapnya disajikan pada Dokumen 05.

---

## 9. Tingkat Signifikansi ($\alpha = 0{,}05$) dan Tingkat Kepercayaan 95%

Seluruh inferensi statistik utama pada proyek menggunakan standar konvensional berikut:
- **Tingkat signifikansi ($\alpha = 0{,}05$):** Digunakan sebagai ambang batas keputusan pada uji hipotesis Chi-Square dan Mann–Whitney U (`decision = "reject H0"` jika $p < 0{,}05$, atau `"fail to reject H0"` jika $p \ge 0{,}05$). Nilai `alpha` dapat dikonfigurasi melalui parameter API dengan default `0.05`.
- **Tingkat kepercayaan 95% (*95% Confidence Level*):** Digunakan sebagai default perhitungan interval kepercayaan (*Confidence Interval* / CI) menggunakan metode **Wilson score** (`confidence_level = 0.95`, sehingga $\alpha = 1 - 0{,}95 = 0{,}05$).

**Catatan Penting mengenai *p-value* dan *Multiple Testing*:**
- Aplikasi menampilkan ***unadjusted p-value*** (nilai-$p$ tanpa penyesuaian) secara *default*.
- **Koreksi Holm global (*global Holm correction*) tidak diterapkan secara otomatis** pada kueri *ad-hoc* antarfilter dan antarvariabel karena belum ada definisi *family of hypotheses* tunggal untuk eksplorasi interaktif (didokumentasikan pada `MULTIPLE_TESTING_NOTE` di [dependencies.py](../../backend/app/api/dependencies.py)).
- Pada dataset besar ($N = 119.390$), perbedaan kecil sekalipun sangat mudah menghasilkan $p < 0{,}001$. Oleh karena itu, pembaca **wajib membedakan signifikansi statistik ($p$-value) dari signifikansi praktis (*effect size* seperti Cramér's V dan *rank-biserial correlation*)**.

---

## 10. Batasan Studi Observasional dan Larangan Klaim Kausal

Berdasarkan desain penelitian dan aturan integritas statistik proyek, terdapat empat batasan mutlak dalam menafsirkan seluruh hasil aplikasi:

1. **Korelasi/Asosiasi $\neq$ Kausalitas:** Menemukan bahwa `Non Refund` atau `City Hotel` atau `lead_time` panjang memiliki tingkat pembatalan lebih tinggi **tidak membuktikan** bahwa faktor tersebut secara langsung *menyebabkan* tamu membatalkan reservasi.
2. **Potensi *Confounding*:** Variabel yang tidak diamati (misalnya perubahan harga kompetitor, kebijakan pembatalan musiman, atau kondisi ekonomi) dapat memengaruhi baik prediktor maupun peluang pembatalan.
3. **Keterbatasan Generalisasi:** Hasil analisis mencerminkan karakteristik dua hotel di Portugal pada Juli 2015–Agustus 2017 dan tidak boleh digeneralisasi sebagai hukum universal industri perhotelan.
4. **Ketidakpastian Akibat Duplikasi:** Karena 26,80% baris merupakan duplikat persis, pembaca harus meninjau hasil sensitivitas duplikasi sebelum menarik kesimpulan kuat tentang besarnya efek (*effect size*).

---

## 11. Ringkasan Keputusan Metodologis dan Referensi Silang

| Topik | Keputusan Proyek | Referensi Terkait |
| :--- | :--- | :--- |
| **Target Analisis** | `is_canceled` (`1` = dibatalkan, `0` = tidak dibatalkan). | [03-research-design.md](../03-research-design.md), [loader.py](../../backend/app/data/loader.py) |
| **Jumlah Kolom** | `32` kolom CSV aktual (`31` variabel publikasi + kolom `hotel`). | [04-data-dictionary.md](../04-data-dictionary.md), [data_manifest.json](../../backend/data/reports/data_manifest.json) |
| **Missing Values** | Normalisasi token `"NA"`/`"NULL"` saat muat; tanpa imputasi; *complete-case* per analisis. | [05-data-preprocessing.md](../05-data-preprocessing.md), [test_loader.py](../../backend/tests/test_loader.py) |
| **Data Leakage** | Blokir `reservation_status` & `reservation_status_date` dari seluruh uji dan probabilitas. | [data-quality-report.md](../../backend/data/reports/data-quality-report.md), [probability.py](../../backend/app/services/probability.py) |
| **Exact Duplicates** | Pertahankan seluruh `119.390` baris pada analisis utama; evaluasi dampak via deduplikasi sementara (`87.396` baris). | [05-data-preprocessing.md](../05-data-preprocessing.md), [sensitivity.py](../../backend/app/services/sensitivity.py) |
| **Ambang Inferensi** | $\alpha = 0{,}05$, 95% Wilson CI, *unadjusted p-value* default tanpa *global Holm correction*, wajib laporkan *effect size*. | [06-statistical-methodology.md](../06-statistical-methodology.md), [dependencies.py](../../backend/app/api/dependencies.py) |
