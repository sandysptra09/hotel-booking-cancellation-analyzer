---
trigger: always_on
description: "Berlaku untuk seluruh pekerjaan dalam proyek Hotel Booking Cancellation Analyzer dan menjaga batasan produk, integritas statistik, serta alur kerja bertahap."
---

# Aturan Proyek

- Perlakukan `AGENTS.md` dan dokumen di `docs/` sebagai sumber kebenaran proyek.
- Kerjakan hanya fase yang secara eksplisit diminta pengguna.
- Berhenti pada setiap checkpoint fase dan tunggu persetujuan sebelum melanjutkan.
- Jangan mengarang data, hasil statistik, sitasi, maupun hasil pengujian.
- Pertahankan dataset mentah; jangan pernah menimpa CSV sumber.
- Backend adalah satu-satunya sumber perhitungan statistik.
- Gunakan `is_canceled` sebagai definisi target: `1` dibatalkan dan `0` tidak dibatalkan.
- Jangan gunakan `reservation_status` atau `reservation_status_date` sebagai variabel penjelas karena keduanya mengandung informasi hasil/pasca-hasil.
- Laporkan ukuran sampel, asumsi, dan ukuran efek yang relevan.
- Asosiasi statistik tidak membuktikan hubungan sebab-akibat.
- Batasi perubahan agar fokus dan jelaskan pertimbangannya.
- Minta persetujuan sebelum menambahkan dependensi, layanan eksternal, MCP server, atau melakukan deployment.
