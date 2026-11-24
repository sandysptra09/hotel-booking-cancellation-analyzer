---
name: analisis-data
description: "Panduan ini membantu agen memeriksa, memvalidasi, mengeksplorasi, dan menyiapkan dataset CSV hotel booking tanpa merusak data mentah."
---

# Skill: Analisis Data dan EDA

## Kapan digunakan
When inspecting, validating or preparing the hotel booking CSV.

## Procedure
1. Confirm exact input path and preserve the source file.
2. Record file metadata and SHA-256.
3. Inspect dimensions, columns and data types.
4. Profile missingness, duplicates, ranges and category values.
5. Validate required fields and target encoding.
6. Compare observed profile to source reference values.
7. Propose cleaning decisions with rationale before applying destructive transformations.
8. Produce a reproducible report and data manifest.

## Guardrails
- Do not assume the downloaded Kaggle file is identical to the publication supplement.
- Do not automatically remove duplicates.
- Do not globally impute missing values without approval and rationale.
- Exclude outcome leakage fields from explanatory analyses.
