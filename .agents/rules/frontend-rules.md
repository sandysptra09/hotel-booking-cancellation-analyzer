---
trigger: glob
globs: "frontend/**/*.ts, frontend/**/*.tsx, frontend/**/*.js, frontend/**/*.jsx, frontend/**/*.css, frontend/**/*.md"
description: "Aktif saat membuat, mengubah, atau meninjau kode dan dokumentasi frontend Next.js/TypeScript pada direktori frontend."
---

# Aturan Frontend

- Gunakan Next.js dan TypeScript.
- Ikuti kontrak API yang disetujui; jangan mengarang endpoint atau field respons.
- Jangan menghitung ulang statistik inferensial di browser.
- Tempatkan pemanggilan API pada lapisan client/service yang dapat digunakan ulang.
- Gunakan state filter bersama dan muat ulang tampilan terkait ketika filter berubah.
- Sediakan state loading, error, empty, dan no-data.
- Beri judul grafik, label sumbu, satuan, dan ukuran sampel.
- Gunakan encoding status yang konsisten dan kontras warna yang aksesibel.
- Pastikan navigasi keyboard dan tata letak responsif.
- Hindari statistik contoh yang di-hardcode pada UI produksi.
