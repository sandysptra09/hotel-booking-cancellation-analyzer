"""Custom dataset template download and stateless upload analysis endpoints."""

from __future__ import annotations

import base64
import binascii
from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.api.dependencies import utc_now
from app.services.custom_dataset import (
    CustomDatasetValidationError,
    analyze_custom_dataset,
    build_template_csv,
    build_template_xlsx,
)

router = APIRouter()


class CustomDatasetUploadRequest(BaseModel):
    filename: str = Field(..., min_length=1, max_length=255)
    content_base64: str = Field(..., min_length=1)


@router.get("/custom-dataset/template")
def download_custom_dataset_template(
    format: Literal["xlsx", "csv"] = Query("xlsx"),
) -> Response:
    """Download the fixed-schema dataset template (.xlsx or .csv) with editable sample rows."""
    if format == "csv":
        data = build_template_csv()
        return Response(
            content=data,
            media_type="text/csv; charset=utf-8",
            headers={
                "Content-Disposition": 'attachment; filename="template_dataset_hotel.csv"'
            },
        )

    data = build_template_xlsx()
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": 'attachment; filename="template_dataset_hotel.xlsx"'
        },
    )


@router.post("/custom-dataset/analyze")
def analyze_uploaded_custom_dataset(payload: CustomDatasetUploadRequest) -> dict:
    """Validate and analyze a user-uploaded .csv or .xlsx dataset in memory (stateless)."""
    try:
        raw_bytes = base64.b64decode(payload.content_base64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(
            status_code=400,
            detail="Format pengkodean file tidak valid. Coba unggah ulang file Anda.",
        ) from exc

    try:
        result = analyze_custom_dataset(
            filename=payload.filename,
            content_bytes=raw_bytes,
        )
    except CustomDatasetValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {
        "data": result,
        "meta": {
            "stateless": True,
            "generated_at": utc_now(),
        },
    }
