# 09 — Panduan UI/UX

## 1. Arah Desain
Buat dashboard analitik akademik yang rapi: modern, terkendali, mengutamakan data (*data-first*), dan mudah dipahami. Hindari dekorasi berlebihan, gradien, dan animasi yang tidak perlu.

## 2. Tata Letak
- Sidebar atau navigasi ringkas untuk lima modul.
- Bilah atas (*top bar*) dengan identitas proyek dan status dataset.
- Konten utama dengan judul halaman yang jelas, penjelasan singkat, dan konten analisis.
- Panel filter bersama, sebaiknya dapat dilipat (*collapsible*) pada layar yang lebih kecil.
- Tata letak responsif untuk laptop, tablet, dan ponsel.

## 3. Hierarki Informasi
1. Apa yang sedang diukur?
2. Apa hasilnya?
3. Berapa banyak catatan yang mendukung hasil tersebut?
4. Metode apa yang digunakan?
5. Apa maknanya, dan apa keterbatasannya?

## 4. Aturan Visualisasi
- Gunakan warna yang konsisten untuk status dibatalkan dan tidak dibatalkan di seluruh halaman.
- Jangan hanya mengandalkan warna; sertakan label/legenda/pola bila berguna.
- Beri label sumbu, satuan, dan kategori.
- Gunakan sumbu persentase untuk proporsi.
- Hindari grafik 3D dan sumbu terpotong (*truncated axes*) yang menyesatkan.
- Sertakan `n` pada subjudul/tooltip grafik.
- Sediakan tabel atau alternatif tekstual untuk grafik penting.

## 5. Penyajian Hasil Statistik
Setiap hasil inferensial harus mencakup:
- Nama uji
- Variabel/kelompok
- H0 dan H1
- Alpha
- Ukuran sampel dan jumlah kelompok
- Statistik uji dan derajat kebebasan (*degrees of freedom*) jika relevan
- *p-value*
- *Effect size*
- Catatan asumsi/diagnostik
- Keputusan dan interpretasi yang hati-hati

## 6. Komponen & Stack Frontend
Implementasi frontend menggunakan **Next.js**, **TypeScript**, **Tailwind CSS**, **shadcn/ui** (fondasi komponen UI), **Recharts** (grafik statistik), **Lucide Icons**, **Zod** (validasi skema), dan **TanStack Query** (*server state* dan pengambilan data). Penggunaan shadcn/ui tidak mengubah batas tanggung jawab frontend/backend: seluruh komputasi statistik tetap berada secara eksklusif di backend.

Komponen bersama (*shared & layout*) aktual yang digunakan di `frontend/src/components/`:
- `AppShell` (`layout/app-shell.tsx`)
- `FilterBar` (`layout/filter-bar.tsx`)
- `PageHeader`, `KpiCard`, `MethodologyNote` (`shared/page-header.tsx`)
- `PValueDisplay` (`shared/p-value-display.tsx`)
- `LoadingState`, `EmptyState`, `ErrorState`, `IsCanceledIgnoredNotice` (`shared/states.tsx`)

Komponen panel fitur aktual per halaman di `frontend/src/features/`:
- `OverviewPanel` (halaman `/`)
- `ProbabilityPanel` (halaman `/probabilitas`)
- `ChiSquarePanel`, `SensitivityPanel` (halaman `/uji-hipotesis`)
- `LeadTimeDistributionPanel`, `MannWhitneyPanel` (halaman `/analisis-lead-time`)
- `DatasetPreviewPanel`, `DatasetMetadataPanel` (halaman `/eksplorasi-dataset`)

*(Catatan: pada rancangan awal sebelum implementasi, dokumen ini sempat mencantumkan nama konseptual seperti `ChartCard`, `DataTable`, `ProbabilitySummary`, `ConfidenceIntervalDisplay`, dan `HypothesisResultCard`; dalam implementasi aktual, peran-peran tersebut dijalankan oleh komponen panel fitur dan komponen bersama di atas).*

## 7. Aksesibilitas
- Gunakan HTML semantik dan nama aksesibel (*accessible names*).
- Pastikan navigasi keyboard dan fokus yang terlihat.
- Pertahankan kontras yang memadai.
- Gunakan ringkasan grafik yang deskriptif.
- Hindari teks yang terlalu kecil dan informasi yang hanya muncul saat *hover*.
- Hormati preferensi *reduced-motion*.

## 8. Bahasa Antarmuka (Keputusan Final)
Bahasa utama seluruh antarmuka aplikasi adalah **Bahasa Indonesia**. Terapkan ketentuan ini secara konsisten pada:
- Navigasi sidebar, judul halaman, dan judul bagian (*section*).
- Dashboard dan kartu statistik (*KPI cards*).
- Label, tombol, form, dan panel filter.
- Tabel dan header kolom tampilan UI.
- Tooltip dan informasi bantuan (*methodology notes*).
- Pesan validasi, pesan error, *loading state*, dan *empty state*.
- Interpretasi hasil pengujian statistik (hindari bahasa kausal).

Ketentuan terminologi:
- Gunakan Bahasa Indonesia yang jelas, konsisten, dan mudah dipahami.
- Pertahankan istilah teknis statistik yang sudah baku seperti `p-value`, `chi-square`, `Mann–Whitney U`, `Cramér's V`, dan `confidence interval` jika diperlukan, disertai penjelasan singkat dalam Bahasa Indonesia bila berpotensi membingungkan pengguna.
- Jangan menerjemahkan nama variabel dataset (`is_canceled`, `lead_time`, `hotel`, `customer_type`, dll.), nama fungsi, endpoint API, atau identifier kode.
- Hindari penggunaan label UI berbahasa Inggris kecuali istilah teknis statistik yang memang perlu dipertahankan.
