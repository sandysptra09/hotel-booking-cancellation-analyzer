---
name: analisis-statistik
description: "Panduan ini membantu agen memilih, menerapkan, memvalidasi, dan menjelaskan metode statistik untuk analisis probabilitas, interval kepercayaan, uji chi-square, dan Mann–Whitney pada proyek ini."
---

# Skill: Analisis Statistik

## Kapan digunakan
When implementing, reviewing or explaining statistical calculations in this project.

## Procedure
1. Identify the research question, variables, measurement scales and active population.
2. Confirm the target definition and effective sample.
3. Inspect missingness and group sizes.
4. Select a method consistent with `docs/06-statistical-methodology.md`.
5. Check assumptions and diagnostics.
6. Calculate using tested SciPy/Statsmodels functions.
7. Report n, statistic, p-value/interval and effect size where applicable.
8. Interpret cautiously; distinguish significance from practical importance.
9. Validate using a small deterministic fixture or independent calculation.

## Guardrails
- Never invent output.
- Never claim causation from observational data.
- Never describe Mann–Whitney as automatically testing medians.
- Never hide sparse expected frequencies.
- Never silently drop missing values.
- Explain the denominator of every probability.
