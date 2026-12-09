"""Aggregated API v1 router."""

from fastapi import APIRouter

from app.api.v1 import (
    custom_dataset,
    dataset,
    export,
    distributions,
    hypothesis,
    insights,
    overview,
    probability,
    risk,
    sensitivity,
)

router = APIRouter()
router.include_router(overview.router, tags=["overview"])
router.include_router(probability.router, tags=["probability"])
router.include_router(hypothesis.router, tags=["hypothesis"])
router.include_router(distributions.router, tags=["distributions"])
router.include_router(dataset.router, tags=["dataset"])
router.include_router(sensitivity.router, tags=["sensitivity"])
router.include_router(insights.router, tags=["insights"])
router.include_router(risk.router, tags=["risk"])
router.include_router(export.router, tags=["export"])
router.include_router(custom_dataset.router, tags=["custom-dataset"])
