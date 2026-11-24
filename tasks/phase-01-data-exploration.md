# Phase 01 — Dataset Exploration and Validation

## Objective
Verify the actual downloaded dataset, its provenance, schema and quality before writing analytical code.

## Inputs
- Project documentation
- Verified read-only raw dataset at `backend/data/raw/hotel_bookings.csv` (never modify)
- Original article PDF (`references/papers/hotel-booking-demand-datasets.pdf`) and references in `docs/04-data-dictionary.md`

## Tasks
1. Inspect repository and locate `backend/data/raw/hotel_bookings.csv`. If missing, do not download or substitute another dataset without approval.
2. Record file name, size and SHA-256 checksum.
3. Load the CSV safely and inspect encoding/separator if necessary.
4. Report actual rows, columns, column names and data types (do not assume 31 vs 32 columns before inspecting the actual file).
5. Inspect missingness, duplicates, category values and numeric ranges.
6. Validate required MVP fields.
7. Verify `is_canceled` values and class counts.
8. Compare observed profile with the commonly reported reference profile; explain differences.
9. Investigate duplicate-looking rows without deleting them.
10. Document leakage fields and recommended exclusions.
11. Produce a data manifest and data quality report.

## Deliverables
- `backend/data/reports/data_manifest.json`
- `backend/data/reports/data-quality-report.md` (or linked summary in `docs/data-quality-report.md`)
- A proposed preprocessing policy (do not silently apply destructive cleaning; any future processed artifacts must go to `backend/data/processed/`)

## Acceptance criteria
- Actual data profile is measured from the supplied file.
- Required fields are present or blockers are documented.
- Missingness and duplicate counts are reported.
- Original file remains unchanged.
- No statistical results are fabricated.
- Differences from reference profile are investigated.

## Validation
Run the EDA script and confirm results are reproducible. Add a checksum verification step.

## Checkpoint
Stop. Present findings, blockers and recommended preprocessing decisions. Wait for user approval before Phase 02.
