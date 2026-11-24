# 06 — Metodologi Statistik

## 1. Konvensi Umum
- Variabel hasil (*Outcome*): `is_canceled` (`1`/`0`)
- Taraf signifikansi (*Significance level*): \(\alpha = 0.05\)
- Tingkat kepercayaan (*Confidence level*): 95%
- Seluruh komputasi dilakukan di backend.
- Laporkan ukuran sampel efektif untuk setiap perhitungan.
- Gunakan uji dua sisi (*two-sided tests*) kecuali ada justifikasi lain.

## 2. Statistik Deskriptif
Untuk variabel numerik, laporkan `n`, jumlah *missing*, *mean*, median, simpangan baku (*standard deviation*), minimum, maksimum, serta kuartil/IQR bila berguna. Untuk variabel kategorikal, laporkan frekuensi dan persentase. Nyatakan apakah simpangan baku menggunakan konvensi sampel (`ddof=1`).

## 3. Probabilitas Empiris
Probabilitas pembatalan keseluruhan:

\[
\hat P(C) = \frac{n(C)}{N}
\]

Probabilitas pembatalan bersyarat (*conditional cancellation probability*) untuk kelompok G:

\[
\hat P(C\mid G) = \frac{n(C\cap G)}{n(G)}
\]

Tampilkan pembilang, penyebut, dan persentase. Definisikan populasi yang direpresentasikan oleh filter aktif.

## 4. Wilson Confidence Interval
Untuk suatu proporsi \(\hat p=x/n\), gunakan *Wilson score interval* dengan nilai kritis *z* untuk tingkat kepercayaan yang dipilih. Default 95% menggunakan sekitar 1,96. Utamakan implementasi teruji seperti `statsmodels.stats.proportion.proportion_confint(method="wilson")`.

Tangani `n=0` sebagai tidak tersedia (*unavailable*), bukan nol. Tampilkan batas interval sebagai persentase dan identifikasi tingkat kepercayaannya.

## 5. Chi-Square Test of Independence
Gunakan tabel kontingensi dari dua variabel kategorikal. Untuk proyek ini:
- `hotel` × `is_canceled`
- `customer_type` × `is_canceled`

Laporkan:
- tabel kontingensi observasi
- frekuensi harapan (*expected frequencies*)
- statistik chi-square
- derajat kebebasan (*degrees of freedom*)
- *p-value*
- alpha dan keputusan
- ukuran sampel
- Cramér's V

Aturan keputusan:
- `p < alpha`: tolak H0
- `p >= alpha`: gagal tolak H0

Jangan menyatakan “terima H0”. Periksa *expected cell frequencies*. Pemilihan metode uji di backend bergantung sepenuhnya pada kondisi tabel kontingensi aktual (bukan sekadar preferensi pengguna):
- **Pearson Chi-Square (`pearson_chi2`):** Tetap digunakan apabila kriteria *fallback* tidak terpenuhi. Jika terdapat sel dengan frekuensi harapan $< 5$ tetapi persentasenya $\le 20\%$ dan tidak ada sel $< 1$, Pearson Chi-Square tetap dipakai disertai peringatan pada `assumption_warnings`.
- **Fisher's Exact Test (`fisher_exact`):** Digunakan secara otomatis sebagai *fallback* untuk tabel kontingensi berukuran **`2 × 2`** ketika kriteria *sparse-cell* terpenuhi (terdapat sel dengan frekuensi harapan $< 1$ atau $> 20\%$ sel memiliki frekuensi harapan $< 5$).
- **Monte Carlo Chi-Square (`monte_carlo_chi2`):** Digunakan secara otomatis sebagai *fallback* untuk tabel berukuran **selain `2 × 2` ($r \times c$)** ketika kriteria *sparse-cell* tersebut terpenuhi.

Ketika metode *fallback* digunakan, respons API menyertakan field `method` yang mengidentifikasi varian uji yang dipakai. Jangan menggabungkan kategori semata-mata untuk memperoleh signifikansi.

Cramér's V:

\[
V = \sqrt{\frac{\chi^2}{n\cdot \min(r-1,c-1)}}
\]

Jaga terhadap tabel degenerat (*degenerate tables*).

## 6. Mann–Whitney U Test
Bandingkan `lead_time` antara:
- pemesanan dibatalkan (`is_canceled=1`)
- pemesanan tidak dibatalkan (`is_canceled=0`)

Laporkan `n` kelompok, median, Q1, Q3, IQR, statistik U, *p-value*, `alternative`, `method`, dan *effect size*. *Rank-biserial correlation* dapat digunakan dengan konvensi tanda berikut: nilai positif menunjukkan pemesanan yang dibatalkan (`is_canceled=1`) cenderung memiliki peringkat `lead_time` lebih tinggi dibandingkan pemesanan tidak dibatalkan (`is_canceled=0`), dan nilai negatif menunjukkan sebaliknya; selalu kembalikan rumus/konvensi tanda persisnya pada `effect_size_definition` di API/UI.

Interpretasi: uji ini mengevaluasi bukti perbedaan distribusi peringkat (*rank distributions*). Uji ini tidak otomatis merupakan uji median kecuali bentuk distribusi kedua kelompok cukup sebanding.

Tangani kelompok kosong dan observasi tidak mencukupi secara eksplisit. Pertimbangkan *ties* dan pemilihan metode SciPy; dokumentasikan apakah perhitungan exact atau asimtotik yang digunakan.

## 7. Pengujian Ganda (*Multiple Testing*)
Rencana inti memiliki dua uji chi-square dan satu uji Mann–Whitney. Tampilkan *unadjusted p-values* secara default dan nyatakan hal ini dengan jelas. Jika aplikasi menyajikan suatu keluarga uji konfirmatori (*family of confirmatory tests*), implementasikan koreksi Holm dan tampilkan *raw* maupun *adjusted p-values*. Perbandingan eksploratori harus dilabeli eksploratori.

## 8. Aturan Interpretasi
- Signifikansi statistik tidak menyiratkan kepentingan praktis (*practical importance*).
- *Effect size* melengkapi *p-value*.
- Asosiasi tidak membuktikan hubungan sebab-akibat.
- Hindari bahasa seperti “X menyebabkan pembatalan”.
- Gunakan deskripsi netral: “berasosiasi dengan”, “proporsi teramati lebih tinggi”, atau “distribusi berbeda”.
- Jangan melebih-lebihkan generalisasi di luar dataset.
