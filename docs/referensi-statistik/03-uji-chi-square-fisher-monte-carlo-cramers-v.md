# 03 — Uji Chi-Square, Fisher's Exact Test, Monte Carlo Chi-Square, dan Cramér's V

Dokumen ini membahas secara mendalam metode pengujian asosiasi antarvariabel kategorikal pada proyek **Hotel Booking Cancellation Analyzer**: **Pearson Chi-Square Test of Independence**, pemeriksaan **expected cell counts**, mekanisme fallback (**Fisher's Exact Test** dan **Monte Carlo Chi-Square**), ukuran efek (**Cramér's V**), serta penanganan ***p-value* underflow**.

---

## Bagian A — Konsep Uji Independensi Pearson Chi-Square

### 1. Tujuan dan Konteks Proyek

**Pearson Chi-Square Test of Independence** digunakan untuk menguji apakah terdapat **asosiasi statistik** antara dua variabel kategorikal dalam tabel kontingensi (*contingency table*), bukan hubungan sebab-akibat. Dalam proyek ini, variabel target selalu `is_canceled` (`0` = tidak dibatalkan, `1` = dibatalkan), sedangkan variabel penjelas kategorikal yang diuji meliputi:
- **Konfirmatori (analisis utama):** `hotel` vs `is_canceled`, `customer_type` vs `is_canceled`.
- **Eksploratif (`is_exploratory = true`):** `deposit_type` vs `is_canceled`, `market_segment` vs `is_canceled`.

### 2. Observed vs Expected Frequency dan Hipotesis

Misalkan tabel kontingensi memiliki $r$ baris (kategori variabel penjelas) dan $c$ kolom (kelas `is_canceled`, sehingga $c = 2$ pada dataset penuh):
- **Observed frequency ($O_{ij}$):** Jumlah observasi aktual pada baris ke-$i$ dan kolom ke-$j$.
- **Expected frequency ($E_{ij}$):** Jumlah observasi yang diharapkan muncul pada sel $(i, j)$ apabila kedua variabel benar-benar independen ($H_0$ benar):
  $$E_{ij} = \frac{R_i \cdot C_j}{N}$$
- **Hipotesis:**
  - $H_0$ (*Null Hypothesis*): Kedua variabel saling independen (proporsi pembatalan sama di seluruh kategori variabel penjelas).
  - $H_1$ (*Alternative Hypothesis*): Terdapat asosiasi antara variabel penjelas dan `is_canceled` (setidaknya ada satu kategori dengan proporsi pembatalan berbeda).

### 3. Rumus Statistik Pearson Chi-Square dan Derajat Kebebasan

$$\chi^2 = \sum_{i=1}^{r} \sum_{j=1}^{c} \frac{(O_{ij} - E_{ij})^2}{E_{ij}}, \qquad df = (r - 1)(c - 1)$$

- **Keterangan Simbol:**
  - $\chi^2$: statistik uji Pearson Chi-Square.
  - $O_{ij}$: frekuensi observasi pada sel baris ke-$i$, kolom ke-$j$.
  - $E_{ij}$: frekuensi harapan pada sel $(i, j)$ di bawah asumsi $H_0$.
  - $R_i$: total baris ke-$i$ ($\sum_{j=1}^c O_{ij}$); $C_j$: total kolom ke-$j$ ($\sum_{i=1}^r O_{ij}$).
  - $N$: total seluruh observasi lengkap (*complete-case*, `sample_size`).
  - $r$: jumlah kategori baris yang teramati; $c$: jumlah kategori kolom yang teramati.
  - $df$: derajat kebebasan (*degrees of freedom*).

### 4. Asumsi dan Keterbatasan

1. **Independensi observasi:** Setiap baris diasumsikan independen (catatan: keberadaan 31.994 baris duplikat persis pada dataset penuh berpotensi melanggar asumsi ini; lihat Dokumen 05).
2. **Skala kategorikal:** Kedua variabel berupa kategori diskrit.
3. **Aproksimasi asimtotik:** Statistik $\chi^2$ mengikuti distribusi Chi-Square hanya secara asimtotik apabila frekuensi harapan (*expected counts*) tidak terlalu kecil (*sparse*).

---

## Bagian B — Pemeriksaan *Expected Cell Counts* dan Aturan Fallback Aktual

Pemeriksaan *expected counts* penting karena ketika $E_{ij}$ terlalu kecil (terutama $< 1$ atau banyak sel $< 5$), penyebut $E_{ij}$ pada rumus $\frac{(O_{ij}-E_{ij})^2}{E_{ij}}$ membuat aproksimasi distribusi $\chi^2$ tidak akurat dan dapat menggelembungkan laju galat tipe I.

Implementasi aktual di `compute_chi_square()` ([hypothesis.py](../../backend/app/services/hypothesis.py#L95-L135)) menerapkan aturan bertingkat berikut:

1. **Hitung Pearson Chi-Square awal tanpa koreksi kontinuitas Yates:** `stats.chi2_contingency(contingency.to_numpy(), correction=False)` untuk memperoleh `chi2_stat`, `p_val_pearson`, `dof`, dan matriks `expected`.
2. **Evaluasi sel jarang (*sparse cells*):** Hitung `cells_below_5` (jumlah sel dengan $E_{ij} < 5$), `cells_below_1` (jumlah sel dengan $E_{ij} < 1$), dan `pct_below_5` (persentase sel $< 5$ dari total sel $r \times c$).
3. **Kondisi pemicu fallback (`cells_below_1 > 0` ATAU `pct_below_5 > 20.0`):**
   - Tambahkan peringatan ke `assumption_warnings` bahwa frekuensi harapan jarang terdeteksi dan aproksimasi Pearson mungkin tidak andal.
   - **Jika tabel berukuran `2 × 2`:** Beralih ke **Fisher's Exact Test** (`method = "fisher_exact"`).
   - **Jika tabel berukuran selain `2 × 2` ($r \times c$):** Beralih ke **Monte Carlo Chi-Square** (`method = "monte_carlo_chi2"`).
4. **Kondisi warning tanpa fallback (`cells_below_5 > 0`, tetapi `cells_below_1 == 0` dan `pct_below_5 <= 20.0`):**
   - **Tetap menggunakan `pearson_chi2`**, namun menyertakan pesan peringatan pada `assumption_warnings` bahwa terdapat sel dengan frekuensi harapan $< 5$ ($\le 20\%$).

---

## Bagian C — Fisher's Exact Test

- **Pengertian:** Fisher's Exact Test menghitung probabilitas *eksak* dari konfigurasi tabel kontingensi $2 \times 2$ (atau yang lebih ekstrem) berdasarkan distribusi hipergeometrik dengan total baris dan kolom tetap, tanpa bergantung pada aproksimasi sampel besar.
- **Kapan Digunakan di Proyek:** Dipilih secara otomatis oleh `compute_chi_square()` **khusus untuk tabel `2 × 2` yang memicu kondisi fallback** (`cells_below_1 > 0` atau `pct_below_5 > 20.0`), misalnya saat dataset disaring ke subkelompok sangat kecil (`lead_time_min`/`lead_time_max` sempit).
- **Hipotesis & Interpretasi:** Menguji $H_0$ bahwa tidak ada asosiasi antara dua variabel biner (proporsi pembatalan sama di kedua kategori). *P-value* dua sisi (`alternative="two-sided"`) menyatakan peluang memperoleh perbedaan proporsi se-ekstrem atau lebih ekstrem dari yang teramati jika $H_0$ benar.
- **Perbedaan dengan Pearson Chi-Square:** Pearson mengandalkan aproksimasi distribusi $\chi^2$ asimtotik, sedangkan Fisher menghitung probabilitas kombinatorial eksak. Fisher tidak selalu lebih baik untuk semua ukuran sampel atau semua tabel—pada sampel besar ($N$ ribuan/puluhan ribu), komputasi hipergeometrik tidak diperlukan karena aproksimasi Pearson sudah sangat akurat, dan untuk tabel $r \times c$ lebih besar dari $2 \times 2$ yang *sparse*, proyek beralih ke Monte Carlo Chi-Square.
- **Implementasi Aktual:** `_, p_val_fisher = stats.fisher_exact(contingency.to_numpy(), alternative="two-sided")` di [hypothesis.py](../../backend/app/services/hypothesis.py#L117-L119). *(Catatan: apabila menyebut odds ratio sebagai statistik tambahan dalam literatur Fisher, odds ratio mengukur rasio peluang antar kelompok, bukan tingkat signifikansi / p-value).*

---

## Bagian D — Monte Carlo Chi-Square

- **Mengapa Diperlukan:** Untuk tabel kontingensi lebih besar dari $2 \times 2$ (tabel $r \times c$) yang memiliki sel *sparse* (seperti `market_segment × is_canceled` berukuran $8 \times 2$ dengan kategori `"Undefined"` hanya $n=2$), Fisher's Exact Test standar pada proyek hanya diterapkan untuk $2 \times 2$, sehingga diperlukan simulasi permutasi **Monte Carlo** untuk mengestimasi *p-value* tanpa mengandalkan aproksimasi asimtotik $\chi^2$.
- **Konsep Simulasi:** Mempertahankan total baris $R_i$ dan total kolom $C_j$ tetap (sehingga matriks harapan $E_{ij}$ tetap sama), lalu mengacak (*permute*) label kolom `is_canceled` berulang kali dan menghitung statistik $\chi^2_{\text{sim}}$ pada setiap replikasi.
- **Rumus Estimasi *P-Value* Monte Carlo:**
  $$p_{\text{MC}} = \frac{\text{count}(\chi^2_{\text{sim}} \ge \chi^2_{\text{obs}} - 10^{-12}) + 1}{B + 1}$$
  - $B$: jumlah replikasi simulasi (parameter aktual `replicates = 5000`, `random_seed = 42`).
  - $\chi^2_{\text{sim}}$: nilai statistik Chi-Square yang dihitung pada tabel hasil permutasi ke-$b$.
  - $\chi^2_{\text{obs}}$: nilai statistik Pearson Chi-Square yang diamati pada data aktual (toleransi `- 1e-12` mencegah galat pembulatan *floating-point*).
  - $\text{count}(\cdot)$: banyaknya replikasi yang menghasilkan $\chi^2_{\text{sim}}$ minimal sebesar $\chi^2_{\text{obs}}$.
  - **Alasan penambahan `+ 1` pada pembilang dan penyebut:** Memasukkan tabel observasi aktual ke dalam distribusi referensi permutasi serta menjamin estimasi $p_{\text{MC}} > 0$ (tidak pernah tepat nol meskipun tidak ada replikasi yang melampaui $\chi^2_{\text{obs}}$).
- **Keterbatasan Resolusi:** Hasilnya bersifat estimasi berbasis simulasi dengan *seed* tetap (`42`) agar reproduksibel; dengan $B = 5.000$, nilai $p_{\text{MC}}$ terkecil yang mungkin adalah $\frac{1}{5001} \approx 0{,}000200$ (`0.00019996`).
- **Penting:** Statistik $\chi^2 = 8497{,}2241$ ($df = 7$) dan Cramér's V $= 0{,}266781$ pada kasus `market_segment` tetap dihitung dari tabel observasi aktual, sementara **Monte Carlo hanya digunakan untuk mengestimasi $p$-value-nya** ($p_{\text{MC}} = 0{,}000200$).

---

## Bagian E — Cramér's V (*Effect Size*)

- **Mengapa *P-Value* Saja Tidak Cukup:** Pada sampel besar ($N = 119.390$), perbedaan proporsi kecil sekali pun dapat menghasilkan $p < 0{,}001$. *Effect size* mengukur **seberapa kuat** asosiasi secara praktis, terlepas dari ukuran sampel.
- **Rumus Cramér's V:**
  $$V = \sqrt{\frac{\chi^2}{N \cdot \min(r - 1, c - 1)}}$$
  - $V$: nilai Cramér's V pada rentang $[0, 1]$.
  - $\chi^2$: statistik Pearson Chi-Square.
  - $N$: ukuran sampel lengkap (`sample_size`).
  - $r, c$: jumlah baris dan kolom pada tabel kontingensi.
- **Interpretasi:**
  - $V = 0$ berarti tidak ada asosiasi sama sekali; $V = 1$ berarti asosiasi sempurna.
  - Interpretasi kekuatan $V$ bergantung pada konteks domain dan nilai $\min(r - 1, c - 1)$ (derajat kebebasan efektif), sehingga patokan ambang batas numerik tidak boleh diterapkan secara kaku tanpa melihat konteks tabel.
  - **Contoh Aktual Proyek:**
    - `hotel` ($df=1$): $V = \mathbf{0{,}136531}$ (signifikan statistik $p < 0{,}001$, kekuatan asosiasi kecil-menengah).
    - `customer_type` ($df=3$): $V = \mathbf{0{,}136439}$ (signifikan statistik $p < 0{,}001$, kekuatan asosiasi kecil-menengah).
    - `market_segment` ($df=7$): $V = \mathbf{0{,}266781}$ (signifikan statistik $p_{\text{MC}} = 0{,}000200$, asosiasi lebih kuat dibanding `hotel` dan `customer_type`).

---

## Ringkasan Pemilihan Metode

| Kondisi Tabel & Expected Counts (`E`) | Metode yang Dipilih (`method`) | Peringatan (`assumption_warnings`) |
| :--- | :--- | :--- |
| Semua $E_{ij} \ge 5$ | `pearson_chi2` | Tidak ada (`[]`). |
| Ada $E_{ij} < 5$ ($\le 20\%$ sel) dan semua $E_{ij} \ge 1$ | `pearson_chi2` | Peringatan sel $< 5$ ($\le 20\%$). |
| $E_{ij} < 1$ atau $> 20\%$ sel memiliki $E_{ij} < 5$, ukuran **`2 × 2`** | `fisher_exact` | Peringatan *sparse expected frequencies*. |
| $E_{ij} < 1$ atau $> 20\%$ sel memiliki $E_{ij} < 5$, ukuran **selain `2 × 2`** | `monte_carlo_chi2` (`B=5000`, `seed=42`) | Peringatan *sparse expected frequencies*. |

---

## Bagian F — Studi Kasus dan Contoh Perhitungan Aktual

### Kasus 1: `hotel × is_canceled` (Perhitungan Pearson Chi-Square Lengkap)

1. **Konteks:** Menguji apakah proporsi pembatalan berasosiasi dengan jenis hotel (`City Hotel` vs `Resort Hotel`, uji konfirmatori utama).
2. **Input Aktual (Observed & Expected Contingency Table, $N = 119.390$):**

| `hotel` | `is_canceled = 0` ($O$) | `is_canceled = 0` ($E$) | `is_canceled = 1` ($O$) | `is_canceled = 1` ($E$) | Total Baris ($R_i$) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **City Hotel** | `46.228` | `49.944,8763` | `33.102` | `29.385,1237` | `79.330` |
| **Resort Hotel** | `28.938` | `25.221,1237` | `11.122` | `14.838,8763` | `40.060` |
| **Total Kolom ($C_j$)** | **`75.166`** | `75.166,0000` | **`44.224`** | `44.224,0000` | **`119.390`** |

3. **Rumus:** $E_{ij} = \frac{R_i C_j}{N}$, $\chi^2 = \sum \frac{(O_{ij}-E_{ij})^2}{E_{ij}}$, $df = (r-1)(c-1)$, $V = \sqrt{\frac{\chi^2}{N \cdot \min(r-1,c-1)}}$.
4. **Definisi Simbol:** $O_{ij}$ = observasi sel; $E_{ij}$ = harapan sel; $N = 119.390$; $r = 2$, $c = 2$.
5. **Substitusi Angka:**
   - Contoh sel `(City Hotel, 0)`: $E_{11} = \frac{79.330 \times 75.166}{119.390} \approx 49.944{,}8763$.
   - Kontribusi 4 sel ke $\chi^2$:
     $$\chi^2 = \frac{(46.228 - 49.944{,}8763)^2}{49.944{,}8763} + \frac{(33.102 - 29.385{,}1237)^2}{29.385{,}1237} + \frac{(28.938 - 25.221{,}1237)^2}{25.221{,}1237} + \frac{(11.122 - 14.838{,}8763)^2}{14.838{,}8763}$$
     $$\chi^2 \approx 276{,}6080 + 470{,}1417 + 547{,}7620 + 931{,}0119 = \mathbf{2225{,}5236}$$
   - $df = (2 - 1)(2 - 1) = \mathbf{1}$.
   - $V = \sqrt{\frac{2225{,}5236}{119.390 \times 1}} = \mathbf{0{,}136531}$.
6. **Hasil:** `method = "pearson_chi2"`, $\chi^2 = 2225{,}5236$, $df = 1$, `p_value_display = "p < 0,001"`, $V = 0{,}136531$, `decision = "reject H0"`.
7. **Interpretasi:** Terdapat asosiasi yang signifikan secara statistik antara jenis hotel dan pembatalan (`City Hotel` lebih tinggi proporsi pembatalannya dibanding `Resort Hotel`), dengan ukuran efek $V = 0{,}1365$ (kecil-menengah).
8. **Keterbatasan:** Tidak membuktikan jenis hotel *menyebabkan* pembatalan; selain itu, analisis sensitivitas duplikasi (Dokumen 05) menunjukkan Cramér's V turun menjadi `0,0716` setelah deduplikasi sementara.

### Kasus 2: `customer_type × is_canceled` (Observed Contingency Table & Ringkasan)

| `customer_type` | `is_canceled = 0` ($O$) | `is_canceled = 0` ($E$) | `is_canceled = 1` ($O$) | `is_canceled = 1` ($E$) |
| :--- | :---: | :---: | :---: | :---: |
| **Contract** | `2.814` | `2.566,1832` | `1.262` | `1.509,8168` |
| **Group** | `518` | `363,2698` | `59` | `213,7302` |
| **Transient** | `53.099` | `56.418,8857` | `36.514` | `33.194,1143` |
| **Transient-Party** | `18.735` | `15.817,6613` | `6.389` | `9.306,3387` |

- **Hasil Aktual:** `method = "pearson_chi2"`, $\chi^2 = 2222{,}5042$, $df = 3$, `p_value_display = "p < 0,001"`, $V = 0{,}136439$, `assumption_warnings = []`.

### Kasus 3: `market_segment × is_canceled` (Fallback Monte Carlo Chi-Square)

| `market_segment` | `is_canceled = 0` ($O$) | `is_canceled = 1` ($O$) | `is_canceled = 0` ($E$) | `is_canceled = 1` ($E$) |
| :--- | :---: | :---: | :---: | :---: |
| **Aviation** | `185` | `52` | `149,2113` | `87,7887` |
| **Complementary** | `646` | `97` | `467,7807` | `275,2193` |
| **Corporate** | `4.303` | `992` | `3.333,6458` | `1.961,3542` |
| **Direct** | `10.672` | `1.934` | `7.936,5323` | `4.669,4677` |
| **Groups** | `7.714` | `12.097` | `12.472,6830` | `7.338,3170` |
| **Offline TA/TO** | `15.908` | `8.311` | `15.247,8880` | `8.971,1120` |
| **Online TA** | `35.738` | `20.739` | `35.556,9996` | `20.920,0004` |
| **Undefined** | `0` | `2` | `1,2592` | `0,7408` |

- **Alasan Fallback Monte Carlo:** Tabel berukuran $8 \times 2$ memiliki 2 dari 16 sel ($12{,}5\%$) dengan $E < 5$ (pada baris `Undefined`: `1,2592` dan `0,7408`) serta **1 sel dengan $E < 1$** (`min = 0,7408`). Karena kondisi `cells_below_1 > 0` terpenuhi dan tabel bukan $2 \times 2$, `compute_chi_square()` otomatis memanggil `_monte_carlo_chi2_pvalue()`.
- **Hasil Aktual:** $\chi^2 = 8497{,}2241$, $df = 7$, $p_{\text{MC}} = 0{,}000200$ (`log10_p_value = -3.6991`), $V = 0{,}266781$, `is_exploratory = true`.
- **Interpretasi:** Terdapat asosiasi eksploratif yang signifikan antara segmen pasar dan pembatalan dengan Cramér's V sebesar `0,2668`.

---

## Bagian G — *P-Value Underflow* dan *Formatting*

- **Makna *P-Value*:** Probabilitas memperoleh statistik uji se-ekstrem atau lebih ekstrem dari hasil sampel **dengan asumsi $H_0$ benar**. *P-value* **bukan** probabilitas bahwa $H_0$ benar.
- **Floating-Point Underflow:** Pada komputer (presisi `float64`), nilai positif sangat kecil (sekitar $< 10^{-308}$) dibulatkan menjadi `0.0`. Pada $\chi^2 = 2225{,}52$ ($df=1$) dan $\chi^2 = 2222{,}50$ ($df=3$), *p-value* matematisnya jauh di bawah batas `float64`, sehingga SciPy mengembalikan `p_value = 0.0`. Secara statistik, **nilai $p$-value tidak pernah benar-benar tepat nol**.
- **Penanganan di [formatting.py](../../backend/app/core/formatting.py):** Fungsi `format_p_value_info()` menghasilkan empat field terstandar:
  - `p_value`: angka float mentah (dapat `0.0` saat underflow).
  - `p_value_underflow`: `true` jika `p_value <= 0.0`, selain itu `false`.
  - `p_value_display`: `"p < 0,001"` jika `p_value < 0.001`, selain itu `"p = x,xxxx"`.
  - `log10_p_value`: dihitung dari `math.log10(p_value)` jika `p_value > 0`, atau dari `stats.chi2.logsf(chi2_stat, dof) / ln(10)` bila berhingga. Pada `hotel` dan `customer_type`, `stats.chi2.logsf` bernilai `-inf` sehingga `log10_p_value` menjadi `null` (*None*) sementara `p_value_display` tetap aman menampilkan `"p < 0,001"`. Pada `market_segment` (Monte Carlo), `p_value = 0.000200` (`p_value_underflow = false`) dengan `log10_p_value = -3.6991`.

---

## Bagian H — Implementasi Python, Pengujian, dan Integrasi API

| Mekanisme | Implementasi & File | Unit / Integration Test Terkait |
| :--- | :--- | :--- |
| **Pearson Chi-Square** | `scipy.stats.chi2_contingency(..., correction=False)` di `compute_chi_square()` ([hypothesis.py](../../backend/app/services/hypothesis.py#L95-L98)) | `test_chi_square_matches_hand_calculated_2x2` ([test_hypothesis.py](../../backend/tests/test_hypothesis.py#L14-L31)) |
| **Fisher's Exact Test** | `scipy.stats.fisher_exact(..., alternative="two-sided")` ([hypothesis.py](../../backend/app/services/hypothesis.py#L116-L119)) | `test_chi_square_sparse_2x2_uses_fisher_exact` ([test_hypothesis.py](../../backend/tests/test_hypothesis.py#L34-L43)) |
| **Monte Carlo Chi-Square** | `_monte_carlo_chi2_pvalue(replicates=5000, seed=42)` ([hypothesis.py](../../backend/app/services/hypothesis.py#L19-L50)) | `test_chi_square_sparse_multigroup_uses_monte_carlo` ([test_hypothesis.py](../../backend/tests/test_hypothesis.py#L46-L58)) |
| **Cramér's V** | `math.sqrt(chi2_stat / (n * min_dim))` ([hypothesis.py](../../backend/app/services/hypothesis.py#L136-L137)) | `test_chi_square_matches_hand_calculated_2x2` ([test_hypothesis.py](../../backend/tests/test_hypothesis.py#L29)) |
| **P-value formatting** | `format_p_value_info()` ([formatting.py](../../backend/app/core/formatting.py#L11-L45)) | `test_chi_square_and_mann_whitney` ([test_api.py](../../backend/tests/test_api.py#L95-L107)) |

- **Penanganan Error:** Jika `n == 0`, tabel degenerat ($< 2$ level baris atau kolom), atau variabel termasuk `LEAKAGE_COLUMNS`/`is_canceled`, `compute_chi_square()` melempar `StatisticalCalculationError` yang dikonversi menjadi `HTTP 422` oleh endpoint `/api/v1/hypothesis/chi-square` ([hypothesis.py API](../../backend/app/api/v1/hypothesis.py#L38-L65)) — teruji pada `test_statistical_insufficiency_returns_422`. Jika filter `is_canceled` dikirim, API mengembalikan `HTTP 400`.
- **Hubungan dengan UI:** Frontend ([ChiSquarePanel](../../frontend/src/features/hypothesis/components/chi-square-panel.tsx)) hanya mengirim parameter `variable`, `alpha`, dan filter aktif ke `/api/v1/hypothesis/chi-square`, lalu menampilkan `p_value_display`, `cramers_v`, `method`, `assumption_warnings`, dan `multiple_testing_note` tanpa menghitung statistik apa pun di sisi browser.
