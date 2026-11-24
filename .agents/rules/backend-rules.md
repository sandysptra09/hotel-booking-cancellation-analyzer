---
trigger: glob
globs: "backend/**/*.py, backend/**/*.toml, backend/**/*.txt, backend/**/*.md"
description: "Aktif saat membuat, mengubah, atau meninjau kode, konfigurasi, dependensi, dan dokumentasi backend Python/FastAPI pada direktori backend."
---

# Aturan Backend

- Gunakan FastAPI, Pydantic, Pandas, NumPy, SciPy, dan Statsmodels jika sesuai kebutuhan.
- Pisahkan route, schema, akses data, filtering, dan layanan statistik.
- Validasi skema dataset dan parameter query.
- Jaga data mentah tetap tidak berubah.
- Terapkan filter melalui layanan bersama agar hasil antarmodul konsisten.
- Sertakan ukuran sampel dan diagnostik metode pada hasil analisis.
- Tangani missing values dan tabel kontingensi dengan frekuensi harapan rendah secara eksplisit.
- Jangan gunakan kolom yang membocorkan informasi hasil sebagai variabel penjelas.
- Jangan mengirim stack trace atau path filesystem lokal kepada klien.
- Tambahkan pengujian deterministik untuk seluruh fungsi statistik.
