# Backend — Hotel Booking Cancellation Analyzer

Backend FastAPI yang menyediakan perhitungan statistik, *shared filtering*, insight ringkas, kalkulator risiko, metadata dataset, eksplorasi dataset terpaginasi, serta ekspor laporan **Excel (`.xlsx`) & PDF (`.pdf`)** (`app/reports/` dengan `openpyxl`, `reportlab`, dan `lxml`) dari dataset CSV yang bersifat *read-only*.

## Prasyarat

- **Python:** `>= 3.14` (sesuai `requires-python = ">=3.14"` pada [pyproject.toml](./pyproject.toml); terverifikasi pada Python `3.14.5`).
- **Package manager:** `pip` dan `venv`.

## Pengaturan Lokal

### Linux / Fedora
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

### Windows (PowerShell)
```powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

### Windows (CMD)
```bat
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\activate.bat
pip install -r requirements.txt
copy .env.example .env
```

## Ketersediaan Dataset

- Dataset `backend/data/raw/hotel_bookings.csv` **sudah disertakan dalam *GitHub Private Repository*** dan langsung tersedia setelah *clone* (tidak perlu mengunduh ulang secara terpisah selama file tersebut ada).
- **Sumber referensi:** https://www.kaggle.com/datasets/jessemostipak/hotel-booking-demand. Dataset mentah bersifat *read-only* dan tidak boleh dimodifikasi.
- Jika file tidak tersedia saat server dijalankan (misalnya terhapus), startup akan gagal dengan `DatasetValidationError: Dataset file not found`.

## Variabel Environment

- `DATASET_PATH`: Path menuju dataset CSV *read-only* (default: `data/raw/hotel_bookings.csv`)
- `MANIFEST_PATH`: Path menuju JSON manifest Phase 01 (default: `data/reports/data_manifest.json`)
- `CORS_ORIGINS`: Daftar origin yang diizinkan, dipisahkan koma (default: `http://localhost:3000`)

## Menjalankan Server API

```bash
uvicorn app.main:app --reload
```

- URL Dasar API: `http://localhost:8000/api/v1`
- Dokumentasi Swagger / OpenAPI: `http://localhost:8000/docs`
- Pemeriksaan Kesehatan (*Health Check*): `http://localhost:8000/health`

## Menjalankan Pengujian

```bash
pytest -v
```

## Dokumentasi Terkait

- [README Utama Proyek](../README.md) — Gambaran umum sistem, cara menjalankan frontend dan backend, serta navigasi dokumentasi.
- [Referensi Statistik & Arsitektur API](../docs/referensi-statistik/05-sensitivitas-duplikasi-dan-arsitektur-api.md) — Pemetaan arsitektur backend/frontend dan endpoint API (dokumentasi interaktif lengkap tersedia di `/docs` Swagger UI saat server berjalan).
