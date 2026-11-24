---
name: pengembangan-fastapi
description: "Panduan ini membantu agen membangun dan menguji API Python menggunakan FastAPI, Pydantic, layanan statistik, dan kontrak API proyek."
---

# Skill: Pengembangan FastAPI

## Procedure
1. Read the API contract and backend rules.
2. Define Pydantic schemas before wiring endpoints.
3. Keep routes thin; put calculations in services.
4. Validate all query parameters.
5. Use consistent error responses and status codes.
6. Add unit and integration tests.
7. Verify generated OpenAPI documentation.
8. Report commands and test outcomes.

## Guardrails
- Never hardcode real statistical results.
- Never expose stack traces, secrets or local paths.
- Do not introduce a database for the MVP.
