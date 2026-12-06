"""FastAPI application entrypoint with lifespan dataset loading and safe error handling."""

from __future__ import annotations

import json
import logging
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import router as api_v1_router
from app.core.config import Settings, get_settings
from app.data.loader import load_dataset

logger = logging.getLogger(__name__)


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application."""
    cfg = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        if getattr(app.state, "dataset", None) is None:
            app.state.dataset = load_dataset(cfg.dataset_path)
        if getattr(app.state, "manifest", None) is None and cfg.manifest_path.exists():
            app.state.manifest = json.loads(cfg.manifest_path.read_text(encoding="utf-8"))
        yield

    app = FastAPI(
        title="Hotel Booking Cancellation Analyzer API",
        version="1.1.0",
        description=(
            "Statistical analysis backend for the Hotel Booking Demand dataset. "
            "Computes descriptive summaries, empirical probabilities, Wilson confidence "
            "intervals, chi-square tests, and Mann-Whitney U tests."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST"],
        allow_headers=["*"],
        expose_headers=["Content-Disposition"],  # lets the browser read export file names
    )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": "request_error",
                "detail": str(exc.detail),
                "status_code": exc.status_code,
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server error", exc_info=exc)
        return JSONResponse(
            status_code=500,
            content={
                "error": "internal_server_error",
                "detail": "An unexpected internal error occurred.",
                "status_code": 500,
            },
        )

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(api_v1_router, prefix=cfg.api_v1_prefix)
    return app


app = create_app()
