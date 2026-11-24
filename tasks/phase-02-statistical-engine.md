# Phase 02 — Statistical Engine

## Objective
Implement and test reusable statistical functions independently of the HTTP API.

## Prerequisite
Phase 01 has been reviewed and approved. Use the actual validated schema and agreed preprocessing policy.

## Tasks
1. Create data-loading and shared-filter interfaces.
2. Implement descriptive summaries.
3. Implement overall and conditional empirical probabilities.
4. Implement Wilson confidence intervals.
5. Implement chi-square independence test with expected-frequency diagnostics and Cramér's V.
6. Implement Mann–Whitney U for lead time, including group summaries and a documented rank-biserial effect-size convention.
7. Handle empty groups, missingness and invalid categories explicitly.
8. Add deterministic unit tests with small fixtures.
9. Verify results independently.

## Deliverables
- Modular statistical service functions
- Unit tests
- Method/assumption notes
- Updated preprocessing and statistical documentation if required

## Acceptance criteria
- All tests pass.
- Results match independent calculations on fixtures.
- Every result carries sample size.
- Warnings are returned for invalid assumptions or sparse tables.
- No frontend or API implementation yet unless required for a minimal isolated test harness.

## Checkpoint
Stop and report test evidence. Wait for approval before Phase 03.
