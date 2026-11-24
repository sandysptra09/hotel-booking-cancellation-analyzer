# Data Quality Report — Hotel Booking Cancellation Analyzer (Phase 01)

**Dataset:** `backend/data/raw/hotel_bookings.csv` (read-only, tidak dimodifikasi)  
**Validation Timestamp (UTC):** `2026-11-17T14:04:08.593260+00:00`  
**Script Reproduksi:** `backend/scripts/eda_phase01.py`  
**Manifest:** `backend/data/reports/data_manifest.json`  

---

## 1. Profil Umum & Integritas File

| Atribut | Nilai Aktual | Referensi (`docs/04-data-dictionary.md`) | Status |
|---|---|---|---|
| Nama file | `hotel_bookings.csv` | `hotel_bookings.csv` | Sesuai |
| Ukuran file | `16,855,599` bytes (~16.07 MiB) | — | Tercatat |
| SHA-256 | `7c2ae42a7353905ea136e5c2287f17c92c5435826598bfbb8491c6f0c7b1fc06` | — | Tercatat |
| Jumlah baris | `119,390` (`0` baris malformed) | `119,390` | Sesuai |
| Jumlah kolom | `32` | `31` (publikasi) / `32` (tabel field) | Terverifikasi (`32`) |
| Rentang tanggal kedatangan | `2015-07-01` s.d. `2017-08-31` | `2015-07-01` s.d. `2017-08-31` | Sesuai |
| Kolom wajib MVP | Lengkap (`6/6` tersedia) | `is_canceled`, `hotel`, `lead_time`, `customer_type`, `deposit_type`, `market_segment` | Valid |

**Penjelasan perbedaan jumlah kolom (`31` vs `32`):**  
File aktual memiliki **32 kolom**, yaitu 31 variabel yang didokumentasikan pada artikel Antonio et al. (2019) ditambah 1 kolom `hotel` (`City Hotel` / `Resort Hotel`) yang menggabungkan kedua subset hotel menjadi satu CSV.

---

## 2. Distribusi Target (`is_canceled`) & Variabel Utama

### Target: `is_canceled`
- `0` (tidak dibatalkan): **75,166** (`62.96%`)
- `1` (dibatalkan): **44,224** (`37.04%`)
- Nilai tidak valid / missing: **0**

### `hotel`
- `City Hotel`: **79,330** (`66.45%`)
- `Resort Hotel`: **40,060** (`33.55%`)

### `customer_type`
- `Transient`: **89,613** (`75.06%`)
- `Transient-Party`: **25,124** (`21.04%`)
- `Contract`: **4,076** (`3.41%`)
- `Group`: **577** (`0.48%`)

### `deposit_type`
- `No Deposit`: **104,641** (`87.65%`)
- `Non Refund`: **14,587** (`12.22%`)
- `Refundable`: **162** (`0.14%`)

### `market_segment`
- `Online TA`: **56,477** (`47.30%`)
- `Offline TA/TO`: **24,219** (`20.29%`)
- `Groups`: **19,811** (`16.59%`)
- `Direct`: **12,606** (`10.56%`)
- `Corporate`: **5,295** (`4.44%`)
- `Complementary`: **743** (`0.62%`)
- `Aviation`: **237** (`0.20%`)
- `Undefined`: **2** (`0.002%`)

### `lead_time` (numerik, hari)
- Minimum: `0` | Maksimum: `737` | Mean: `104.0114` | Median: `69.0` | Nilai negatif: `0`

---

## 3. Ringkasan Missing Values

Dari 32 kolom, **28 kolom memiliki 0 missing values** (termasuk seluruh 6 kolom wajib MVP). Empat kolom berikut mengandung nilai hilang (seluruhnya berupa token literal `"NA"`/`"NULL"`):

| Kolom | Tipe Inferensi | Jumlah Missing | Persentase | Catatan |
|---|---|---|---|---|
| `children` | `integer` | `4` | `0.0034%` | Token `"NA"` |
| `country` | `string/categorical` | `488` | `0.4087%` | Token `"NULL"` |
| `agent` | `integer` (ID) | `16,340` | `13.6862%` | Token `"NULL"` (sering berarti booking tanpa agen) |
| `company` | `integer` (ID) | `112,593` | `94.3069%` | Token `"NULL"` (mayoritas booking non-korporat) |

---

## 4. Ringkasan Duplikasi & Anomali Domain

- **Duplikasi baris persis (*exact duplicate rows*):**
  - Jumlah baris unik (*distinct*): **87,396**
  - Jumlah baris duplikat tambahan: **31,994** (`26.80%` dari 119,390 baris)
  - Total baris yang terlibat dalam kelompok duplikat: **40,165**
  - *Catatan*: Dataset tidak memiliki ID reservasi unik; baris identik dapat berasal dari pemesanan grup/rombongan pada tanggal dan agen yang sama maupun duplikasi pencatatan. Sesuai kebijakan `docs/05-data-preprocessing.md`, duplikat **tidak dihapus otomatis** tanpa keputusan pengguna.
- **Anomali domain:**
  - `adr < 0`: **1 baris** (`min = -6.38`, `max = 5400.0`).
  - Total tamu nol (`adults + children + babies == 0`): **180 baris**.
  - Kategori `"Undefined"`: `market_segment` (`2` baris), `distribution_channel` (`5` baris), `meal` (`1,169` baris).
- **Verifikasi Outcome Leakage:**
  - `reservation_status`: `Check-Out` (`75,166`) = persis jumlah `is_canceled=0` (`75,166`); `Canceled` (`43,017`) + `No-Show` (`1,207`) = `44,224` = persis jumlah `is_canceled=1`.
  - `reservation_status` dan `reservation_status_date` wajib **dikecualikan** sebagai variabel penjelas.

---

## 5. Rekomendasi Kebijakan Preprocessing (Menunggu Persetujuan)

1. **Pertahankan seluruh 119,390 baris sebagai basis data mentah read-only** (`backend/data/raw/hotel_bookings.csv`), tanpa penghapusan duplikat otomatis.
2. **Normalisasi token missing (`"NA"`, `"NULL"`) menjadi `null`/`NaN` terstandar saat pemuatan**, tanpa imputasi global. Gunakan *complete-case analysis* per variabel analisis.
3. **Pertahankan 1 baris `adr < 0` dan 180 baris `zero_total_guests` pada dataset inti**, namun beri catatan/opsi sensitivitas bila kelak dilakukan analisis khusus `adr` (variabel sekunder).
4. **Tangani kategori langka** (mis. `market_segment = "Undefined"` sebanyak 2 baris, atau `deposit_type = "Refundable"` sebanyak 162 baris) dengan menjaga transparansi frekuensi harapan pada uji chi-square (tidak menggabungkan kategori secara diam-diam).
5. **Blokir `reservation_status` dan `reservation_status_date`** dari seluruh endpoint analisis/penjelasan variabel penjelas (hanya boleh tampil pada pratinjau tabel mentah atau metadata jika diizinkan).
