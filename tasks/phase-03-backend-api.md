# Phase 03 — FastAPI Backend

## Objective
Expose validated statistical services through a documented API.

## Prerequisite
Phase 02 is approved.

## Tasks
1. Establish FastAPI application structure and configuration.
2. Add Pydantic response schemas.
3. Add shared query-filter validation.
4. Implement endpoints from `docs/10-API-contract.md`.
5. Add consistent error responses and CORS configuration.
6. Add API integration tests.
7. Verify Swagger/OpenAPI documentation.
8. Document local setup and environment variables.

## Deliverables
- FastAPI application
- API routes and schemas
- Integration tests
- `.env.example`
- Backend README/setup instructions

## Acceptance criteria
- Endpoints return computed results, not placeholders.
- Invalid inputs are rejected clearly.
- Filters are applied consistently.
- Responses include sample sizes and metadata.
- Tests pass and OpenAPI docs are usable.

## Checkpoint
Stop. Provide endpoint examples and test report. Wait for approval before Phase 04.
