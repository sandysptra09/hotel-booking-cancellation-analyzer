"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class Settings:
    """Backend runtime settings."""

    dataset_path: Path
    manifest_path: Path
    cors_origins: list[str]
    api_v1_prefix: str = "/api/v1"


def get_settings() -> Settings:
    """Load settings from environment variables with safe local defaults."""
    raw_dataset = os.getenv("DATASET_PATH", "data/raw/hotel_bookings.csv")
    raw_manifest = os.getenv("MANIFEST_PATH", "data/reports/data_manifest.json")
    raw_cors = os.getenv("CORS_ORIGINS", "http://localhost:3000")

    dataset_path = Path(raw_dataset)
    if not dataset_path.is_absolute():
        dataset_path = BASE_DIR / dataset_path

    manifest_path = Path(raw_manifest)
    if not manifest_path.is_absolute():
        manifest_path = BASE_DIR / manifest_path

    cors_origins = [origin.strip() for origin in raw_cors.split(",") if origin.strip()]
    return Settings(
        dataset_path=dataset_path,
        manifest_path=manifest_path,
        cors_origins=cors_origins,
    )
