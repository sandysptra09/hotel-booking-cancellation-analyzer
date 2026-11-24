# 12 — Peta Jalan Pengembangan (v1.1)

## Aturan Eksekusi
Peta jalan (*roadmap*) ini bersifat berurutan. Agen tidak boleh mengeksekusi seluruh fase dalam satu kali jalan. Pengguna meminta satu fase pada satu waktu. Setiap fase berakhir dengan titik pemeriksaan (*review checkpoint*) dan persetujuan eksplisit.

## Ringkasan Fase

| Fase | Fokus | Deliverable Utama |
|---|---|---|
| 0 | Penyiapan repositori dan agen | Struktur kerja dan instruksi |
| 1 | Eksplorasi dataset | Profil data dan laporan kualitas |
| 2 | Mesin statistik (*statistical engine*) | Fungsi perhitungan teruji |
| 3 | Backend FastAPI | Endpoint API tervalidasi |
| 4 | Frontend Next.js | Lima modul analitik |
| 5 | Integrasi | Filter bersama dan alur data lengkap |
| 6 | QA dan finalisasi | Bukti pengujian, README, dan deployment opsional |

*Catatan:* Fase 0 (struktur repositori, `AGENTS.md`, `.agents/`, `docs/`, dan `tasks/`) telah diselesaikan pada paket awal repositori; oleh karena itu `tasks/` dimulai dari `phase-01-data-exploration.md`.

## Jadwal Lima Minggu yang Disarankan
- Minggu 1: penyiapan repositori, verifikasi sumber, EDA, dan kebijakan preprocessing
- Minggu 2: mesin statistik dan API backend
- Minggu 3: modul frontend dan visualisasi
- Minggu 4: integrasi, konsistensi filter, dan validasi statistik
- Minggu 5: QA, aksesibilitas, dokumentasi, dan deployment opsional

## Definisi Selesai (*Definition of Done*)
- Asal-usul (*provenance*) dataset dan skema aktual terdokumentasi.
- Masalah kualitas data terlihat dan ditangani secara transparan.
- Fungsi statistik lulus pengujian deterministik.
- Kontrak API dan tipe frontend selaras.
- Lima modul bekerja dengan filter yang konsisten.
- Hasil menyertakan `n`, metode, asumsi, dan *effect size* yang sesuai.
- Tidak ada klaim kausal atau prediktif yang tidak didukung.
- README memuat instruksi penyiapan yang reprodusibel.
