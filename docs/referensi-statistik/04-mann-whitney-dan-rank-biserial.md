# 04 — Uji Mann–Whitney U dan Rank-Biserial Correlation

Dokumen ini menjelaskan teori, rumus matematis, aturan pemilihan metode aktual, studi kasus pada variabel `lead_time`, serta implementasi backend dan API untuk **uji Mann–Whitney U** dan ukuran efek **rank-biserial correlation** pada proyek **Hotel Booking Cancellation Analyzer**.

---

## A. Konsep Mann–Whitney U Test

### 1. Tujuan dan Perbandingan dengan *Independent Samples t-Test*

**Mann–Whitney U Test** (sering disebut juga *Wilcoxon rank-sum test*) adalah uji statistik non-parametrik untuk membandingkan dua kelompok independen. Dalam proyek ini, uji ini membandingkan distribusi variabel numerik `lead_time` antara dua kelompok hasil pemesanan:
- **Kelompok 1 (`canceled`):** reservasi dengan `is_canceled = 1` ($n_1$).
- **Kelompok 2 (`not_canceled`):** reservasi dengan `is_canceled = 0` ($n_0$).

Perbedaannya dengan *independent samples t-test*:
- ***t*-test** membandingkan **mean** dua kelompok dan mengasumsikan data berdistribusi normal (atau sampel sangat besar dengan varians yang stabil terhadap outlier) pada skala interval/rasio.
- **Mann–Whitney U** bekerja berdasarkan **peringkat (*ranks*)** dari gabungan seluruh observasi, tidak mengasumsikan distribusi normal, dan jauh lebih tahan (*robust*) terhadap distribusi miring (*skewed*) serta nilai ekstrem (*outliers*) seperti `lead_time` yang merentang dari `0` hingga `737` hari.

### 2. Hipotesis dan Makna Perbandingan Peringkat

- **Hipotesis nol ($H_0$):** Distribusi `lead_time` pada kelompok `is_canceled = 1` dan `is_canceled = 0` adalah identik (tidak ada kecenderungan salah satu kelompok memiliki nilai/peringkat yang lebih besar secara stokastik: $P(X_1 > X_0) = P(X_0 > X_1)$).
- **Hipotesis alternatif ($H_1$):**
  - `two-sided` (*default*): Distribusi kedua kelompok berbeda ($P(X_1 > X_0) \ne 0{,}5$, dengan mengabaikan *ties*).
  - `greater`: Kelompok `is_canceled = 1` cenderung memiliki nilai lebih besar daripada `is_canceled = 0`.
  - `less`: Kelompok `is_canceled = 1` cenderung memiliki nilai lebih kecil daripada `is_canceled = 0`.

> **Peringatan Metodologis Penting:**  
> Mann–Whitney U **tidak secara otomatis menguji perbedaan median**. Uji ini menguji pergeseran peringkat / dominasi stokastik antara dua distribusi. Interpretasi hasil sebagai *perbedaan median* hanya sah secara ketat apabila kedua kelompok memiliki bentuk dan sebaran distribusi yang sebanding (*pure location shift*). Karena sebaran (`IQR`) kedua kelompok pada data aktual berbeda (`166` hari vs `115` hari), proyek melaporkan median dan IQR sebagai ringkasan deskriptif pendukung, bukan mengklaim uji ini semata-mata menguji kesamaan median.

### 3. Asumsi Uji

1. **Independensi observasi:** Observasi antar kelompok dan di dalam masing-masing kelompok bersifat independen (catatan: retensi *exact duplicates* pada dataset penuh memengaruhi asumsi ini; lihat Bagian F dan Dokumen 05).
2. **Skala data minimal ordinal:** Nilai dapat diurutkan dari terkecil hingga terbesar (`lead_time` berskala rasio/numerik sehingga memenuhi syarat).

---

## B. Rumus dan Simbol

### 1. Peringkat Gabungan (*Pooled Ranking*) dan Jumlah Peringkat

Seluruh $N = n_1 + n_0$ observasi dari kedua kelompok digabungkan dan diurutkan dari terkecil ke terbesar, lalu diberi peringkat $1, 2, \dots, N$. Jika terdapat nilai yang sama (**ties**), setiap observasi bernilai sama memperoleh **rata-rata peringkat** (*average rank*).

Misalkan:
- $n_1$: jumlah observasi pada kelompok pertama (`is_canceled = 1`).
- $n_0$: jumlah observasi pada kelompok kedua (`is_canceled = 0`).
- $R_1$: jumlah peringkat (*rank sum*) untuk kelompok `is_canceled = 1`.
- $R_0$: jumlah peringkat (*rank sum*) untuk kelompok `is_canceled = 0`.

### 2. Statistik $U_1$, $U_0$, dan Nilai $U$ Backend

$$U_1 = R_1 - \frac{n_1(n_1 + 1)}{2}, \qquad U_0 = R_0 - \frac{n_0(n_0 + 1)}{2}$$

Kedua statistik selalu memenuhi identitas:

$$U_1 + U_0 = n_1 \cdot n_0$$

Pada implementasi backend (`stats.mannwhitneyu(x=canceled_vals, y=not_canceled_vals, ...)` di [hypothesis.py](../../backend/app/services/hypothesis.py#L224-L231)), SciPy mengembalikan statistik yang berasosiasi dengan argumen pertama `x`, yaitu **$U_1$** (untuk kelompok `is_canceled = 1` terhadap `is_canceled = 0`). Secara intuitif, $U_1$ menghitung berapa kali pasangan $(x_i, y_j)$ memenuhi $x_i > y_j$ (ditambah $0{,}5$ untuk setiap pasangan seri $x_i = y_j$).

### 3. Perhitungan *P-Value*: *Exact* vs *Asymptotic* (Tie Correction & Continuity Correction)

- **Metode *Exact*:** Menghitung distribusi probabilitas kombinasi peringkat secara tepat untuk ukuran sampel sangat kecil tanpa *ties*.
- **Metode *Asymptotic*:** Menggunakan pendekatan distribusi normal standar terhadap statistik $U_1$ dengan mean $\mu_U = \frac{n_1 n_0}{2}$. Pada bagian varians/simpangan baku, penting untuk membedakan dua kondisi:
  1. **Tanpa *ties*:**
     $$\sigma_U = \sqrt{\frac{n_1 n_0 (n_1 + n_0 + 1)}{12}}$$
  2. **Dengan *tie correction* (diterapkan oleh SciPy untuk *p-value* utama saat terdapat *ties*):**
     $$\sigma_{U,\text{ties}} = \sqrt{\frac{n_1 n_0}{12}\left[(N + 1) - \frac{\sum_{j=1}^{k}(t_j^3 - t_j)}{N(N - 1)}\right]}$$
     di mana $N = n_1 + n_0$, $k$ adalah banyaknya kelompok nilai kembar (*ties*), dan $t_j$ adalah jumlah observasi pada kelompok *tie* ke-$j$. Kehadiran *ties* memperkecil varians $\sigma_{U,\text{ties}}^2$.
- **Perilaku Aktual `scipy.stats.mannwhitneyu()` di Proyek:**
  Pada [hypothesis.py](../../backend/app/services/hypothesis.py#L224-L229), backend memanggil:
  `stats.mannwhitneyu(x=canceled_vals, y=not_canceled_vals, alternative=alternative, method=method_used)`
  Karena `use_continuity` tidak diubah, SciPy menggunakan nilai *default* **`use_continuity=True`** (koreksi kontinuitas $0{,}5$ pada pendekatan asimtotik, yaitu mengurangi $|U_1 - \mu_U|$ sebesar $0{,}5$ pada arah menuju nol) serta menerapkan **tie correction** ($\sigma_{U,\text{ties}}$) saat menghitung `res.pvalue`.
- **Catatan Khusus Fallback `log10_p_value` saat *Underflow*:**
  Apabila `res.pvalue == 0.0` (*floating-point underflow*) pada metode `asymptotic`, blok fallback di [hypothesis.py](../../backend/app/services/hypothesis.py#L238-L247) mengestimasi orde magnitudo `log10_p_value` melalui `stats.norm.logsf(z)` menggunakan aproksimasi $\sigma_U = \sqrt{\frac{n_1 n_0 (n_1 + n_0 + 1)}{12}}$ (tanpa koreksi *ties* maupun koreksi kontinuitas). Oleh karena itu, pada kasus dengan `has_ties = true` dan `p_value == 0.0`, `log10_p_value` berfungsi sebagai estimasi orde magnitudo asimtotik, sementara keputusan uji dan `p_value` utama tetap berasal dari `stats.mannwhitneyu()`.

---

## C. Aturan Pemilihan Metode Aktual di Backend

Implementasi di `compute_mann_whitney()` ([hypothesis.py](../../backend/app/services/hypothesis.py#L218-L229)) meniru aturan `'auto'` SciPy secara eksplisit agar field `method` pada respons API dapat dilaporkan dengan pasti:

1. **Deteksi *ties*:** Backend menggabungkan kedua array lalu memeriksa apakah jumlah nilai unik lebih kecil dari total elemen (`has_ties = len(np.unique(combined)) < len(combined)`).
2. **Aturan pemilihan:**
   - Gunakan **`method = "exact"`** **hanya jika `max(n1, n0) <= 8` DAN `not has_ties`**.
   - Untuk seluruh kondisi lainnya (termasuk seluruh analisis pada dataset penuh maupun subkelompok dengan $n > 8$ atau terdapat *ties*), gunakan **`method = "asymptotic"`**.
3. **Mengapa *ties* memengaruhi metode *exact*?** Perhitungan *exact* standar mengasumsikan tidak ada peringkat kembar sehingga semua $\binom{n_1 + n_0}{n_1}$ permutasi peringkat memiliki peluang yang sama. Ketika banyak nilai kembar (*ties*) muncul—seperti pada `lead_time` yang berupa bilangan bulat hari—distribusi null *exact* berubah dan pendekatan asimtotik dengan koreksi *ties* dari SciPy digunakan.

---

## D. *Rank-Biserial Correlation* ($r_{rb}$)

### 1. Mengapa *P-Value* Tidak Cukup?

Dengan total sampel $N = 119.390$, selisih kecil antar dua kelompok hampir pasti menghasilkan $p < 0{,}001$. Oleh karena itu, diperlukan ukuran efek (*effect size*) untuk menilai seberapa besar perbedaan peringkat secara praktis.

### 2. Rumus dan Interpretasi Arah Tanda

Proyek menggunakan **rank-biserial correlation** yang didefinisikan langsung dalam kode ([hypothesis.py](../../backend/app/services/hypothesis.py#L233)):

$$r_{rb} = \frac{2 U_1}{n_1 \cdot n_0} - 1$$

- **Definisi simbol:**
  - $U_1$: statistik Mann–Whitney $U$ untuk kelompok `is_canceled = 1` (`canceled`) terhadap kelompok `is_canceled = 0` (`not_canceled`).
  - $n_1$: jumlah observasi pada kelompok `is_canceled = 1`.
  - $n_0$: jumlah observasi pada kelompok `is_canceled = 0`.
- **Rentang nilai:** $[-1, +1]$.
- **Interpretasi tanda sesuai urutan kelompok aktual (`x = canceled`, `y = not_canceled`):**
  - **$r_{rb} > 0$ (positif):** Reservasi yang **dibatalkan (`is_canceled = 1`)** cenderung memiliki peringkat `lead_time` **lebih tinggi** daripada reservasi yang **tidak dibatalkan (`is_canceled = 0`)**. Nilai $+1$ berarti seluruh observasi `canceled` lebih besar daripada seluruh observasi `not_canceled`.
  - **$r_{rb} < 0$ (negatif):** Reservasi yang **dibatalkan (`is_canceled = 1`)** cenderung memiliki peringkat `lead_time` **lebih rendah** daripada reservasi yang **tidak dibatalkan (`is_canceled = 0`)**.
  - **$r_{rb} = 0$:** Tidak ada dominasi peringkat antara kedua kelompok ($U_1 = \frac{n_1 n_0}{2}$).
- **Kewaspadaan interpretasi besar efek:** Besar $r_{rb}$ harus dinilai bersama konteks domain (selisih hari aktual, median, dan IQR) tanpa menerapkan ambang batas kategorik universal secara kaku.

---

## E. Studi Kasus Aktual: `lead_time` Berdasarkan `is_canceled`

1. **Konteks & Tujuan:** Membandingkan distribusi waktu tunggu pemesanan (`lead_time`, dalam hari) antara reservasi yang dibatalkan (`is_canceled = 1`) dan tidak dibatalkan (`is_canceled = 0`) pada dataset penuh.
2. **Data Input Aktual ($N = 119.390$, `excluded_missing_count = 0`):**

| Kelompok (`is_canceled`) | Jumlah ($n$) | Mean (hari) | Median (hari) | $Q_1$ (hari) | $Q_3$ (hari) | IQR (hari) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`canceled` (`is_canceled = 1`)** | `44.224` ($n_1$) | `144,8488` | **`113`** | `48` | `214` | **`166`** |
| **`not_canceled` (`is_canceled = 0`)** | `75.166` ($n_0$) | `79,9847` | **`45`** | `9` | `124` | **`115`** |

3. **Statistik Uji Aktual (Output `compute_mann_whitney`):**
   - `method`: `"asymptotic"` (`has_ties = true`)
   - $U_1 = \mathbf{2.291.186.266{,}5}$ (dan $U_0 = n_1 n_0 - U_1 = 3.324.141.184 - 2.291.186.266{,}5 = 1.032.954.917{,}5$)
   - `p_value`: `0.0` (`p_value_underflow = true`, `p_value_display = "p < 0,001"`, `log10_p_value = -2600.7735`)
   - `decision`: `"reject H0"` pada $\alpha = 0{,}05$
4. **Substitusi Rank-Biserial Correlation:**
   $$n_1 \cdot n_0 = 44.224 \times 75.166 = 3.324.141.184$$
   $$r_{rb} = \frac{2 \times 2.291.186.266{,}5}{3.324.141.184} - 1 = \frac{4.582.372.533}{3.324.141.184} - 1 \approx 1{,}378513 - 1 = \mathbf{+0{,}378513}$$
5. **Interpretasi Hasil:**
   - **Makna $U_1$ dan $r_{rb} = +0{,}378513$:** Tanda positif menunjukkan bahwa reservasi yang **dibatalkan** secara konsisten cenderung memiliki peringkat `lead_time` **lebih tinggi** dibandingkan reservasi yang **tidak dibatalkan**. Secara deskriptif, median kelompok `canceled` (`113` hari) lebih tinggi daripada kelompok `not_canceled` (`45` hari).
   - **Makna *p-value*:** $p < 0{,}001$ ($\log_{10} p \approx -2600{,}77$) menunjukkan bukti statistik sangat kuat terhadap $H_0$, namun besarnya efek praktis ditunjukkan oleh $r_{rb} \approx +0{,}3785$ (efek moderat/nyata dalam konteks pemesanan hotel), bukan dari kecilnya $p$-value semata.
   - **Mengapa tidak cukup mengklaim ini uji median:** Perhatikan bahwa `IQR` kelompok `canceled` (`166` hari) jauh lebih lebar daripada `not_canceled` (`115` hari). Karena sebaran kedua distribusi berbeda, Mann–Whitney U di sini membuktikan perbedaan distribusi/dominasi peringkat secara keseluruhan, bukan sekadar pergeseran median dengan bentuk distribusi identik.

---

## F. Interpretasi dan Keterbatasan

1. **Membaca Hasil terhadap $\alpha = 0{,}05$:** Keputusan `"reject H0"` terjadi apabila `p_value < 0.05`. Namun karena $N = 119.390$, evaluasi wajib menyertakan `effect_size` ($r_{rb}$) serta median/IQR kedua kelompok.
2. **Konteks Pembatalan & Larangan Klaim Kausal:** Temuan bahwa pemesanan dengan `lead_time` lebih panjang lebih sering berakhir dibatalkan bersifat **asosiatif (observasional)**, bukan kausal. Pemesanan jauh hari memberi lebih banyak waktu bagi perubahan rencana tamu atau pencarian alternatif yang lebih murah, tetapi `lead_time` panjang itu sendiri tidak membuktikan kausalitas langsung.
3. **Pengaruh *Ties*, Bentuk Distribusi, *Outlier*, dan Duplikasi:**
   - **Ties & Outlier:** `lead_time` diskrit dalam satuan hari sehingga banyak *ties* (`has_ties = true`), dan distribusinya miring kanan hingga `737` hari; Mann–Whitney U tetap valid menggunakan aproksimasi asimtotik dan jauh lebih stabil dibanding uji parametrik.
   - **Independensi Observasi:** Keberadaan `31.994` baris duplikat tambahan dapat menggelembungkan statistik $U$ dan $r_{rb}$; analisis sensitivitas menunjukkan $r_{rb}$ turun dari `+0,3785` menjadi `+0,2926` setelah deduplikasi sementara (Dokumen 05).
   - **Cakupan Dataset:** Hasil berlaku untuk data historis dua hotel di Portugal (2015–2017) dan menggunakan *unadjusted p-value* tanpa koreksi Holm global otomatis.

---

## G. Implementasi Python dan API

Seluruh perhitungan statistik Mann–Whitney U dan *rank-biserial correlation* dijalankan **sepenuhnya di backend Python**; frontend hanya meminta hasil dari API dan menampilkannya ke pengguna.

| Komponen | Implementasi Aktual | Lokasi File |
| :--- | :--- | :--- |
| **Service Mann–Whitney & $r_{rb}$** | `compute_mann_whitney()` memanggil `scipy.stats.mannwhitneyu(..., alternative=alternative, method=method_used)`, menghitung `r_rb = (2.0 * u_stat) / (n1 * n0) - 1.0`, dan `log10_p_value`. | [hypothesis.py](../../backend/app/services/hypothesis.py#L176-L274) |
| **Formatting *P-Value*** | `format_p_value_info()` menyusun `p_value_display` dan `p_value_underflow`. | [formatting.py](../../backend/app/core/formatting.py#L11-L45) |
| **Schema Response** | `MannWhitneyResponse`, `MannWhitneyData`, `MannWhitneyGroupSummary`. | [responses.py](../../backend/app/schemas/responses.py#L109-L140) |
| **API Route** | `GET /api/v1/hypothesis/mann-whitney` (`target_metric`, `alternative`, `alpha`, shared filters dengan `allow_is_canceled=False`). | [api/v1/hypothesis.py](../../backend/app/api/v1/hypothesis.py#L68-L100) |
| **Frontend Component** | `MannWhitneyPanel` menampilkan ringkasan kelompok (n, median, Q1, Q3, IQR), nilai $U$, $p$-value, $r_{rb}$, dan catatan metodologis. | [mann-whitney-panel.tsx](../../frontend/src/features/lead-time/components/mann-whitney-panel.tsx) |
| **Unit & API Tests** | Menguji mode `exact` & tanda $r_{rb}=+1{,}0$, mode `asymptotic` dengan *ties*, error kelompok kosong (`422`), dan penolakan `is_canceled` (`400`). | [test_hypothesis.py](../../backend/tests/test_hypothesis.py#L76-L108), [test_api.py](../../backend/tests/test_api.py#L108-L123) |

---

## H. Referensi dan Navigasi

- **Implementasi Backend & Schema:** [hypothesis.py](../../backend/app/services/hypothesis.py), [responses.py](../../backend/app/schemas/responses.py), [api/v1/hypothesis.py](../../backend/app/api/v1/hypothesis.py)
- **Pengujian:** [test_hypothesis.py](../../backend/tests/test_hypothesis.py), [test_api.py](../../backend/tests/test_api.py)
- **Frontend:** [mann-whitney-panel.tsx](../../frontend/src/features/lead-time/components/mann-whitney-panel.tsx)
- **Kontrak API & Metodologi:** [10-API-contract.md](../10-API-contract.md), [06-statistical-methodology.md](../06-statistical-methodology.md)
- **Seri Referensi Statistik:**
  - [01 — Landasan Metodologi dan Data](./01-landasan-metodologi-dan-data.md)
  - [02 — Statistik Deskriptif dan Probabilitas](./02-statistik-deskriptif-dan-probabilitas.md)
  - [03 — Uji Chi-Square, Fisher's Exact Test, Monte Carlo Chi-Square, dan Cramér's V](./03-uji-chi-square-fisher-monte-carlo-cramers-v.md)
