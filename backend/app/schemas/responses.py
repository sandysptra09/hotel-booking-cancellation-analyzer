"""Pydantic v2 response schemas aligned with docs/10-API-contract.md (v1.1)."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class ErrorResponse(BaseModel):
    error: str
    detail: str
    status_code: int


class ApiEnvelope(BaseModel):
    sample_size: int
    excluded_missing_count: int = 0
    filters_applied: dict[str, Any] = Field(default_factory=dict)
    generated_at: str


class HotelBreakdownItem(BaseModel):
    hotel: str
    total_bookings: int
    canceled_bookings: int
    not_canceled_bookings: int
    cancellation_rate: float


class OverviewData(BaseModel):
    total_bookings: int
    canceled_bookings: int
    not_canceled_bookings: int
    cancellation_rate: float
    hotel_breakdown: list[HotelBreakdownItem]
    arrival_date_min: str | None = None
    arrival_date_max: str | None = None
    anomalies: dict[str, int]


class OverviewResponse(ApiEnvelope):
    data: OverviewData


class ProportionCI(BaseModel):
    successes: int
    trials: int
    proportion: float | None
    confidence_level: float
    ci_lower: float | None
    ci_upper: float | None
    available: bool
    warning: str | None = None


class GroupProportionCI(ProportionCI):
    group: str


class ProbabilityData(BaseModel):
    group_by: str | None
    overall: ProportionCI
    groups: list[GroupProportionCI]


class ProbabilityResponse(ApiEnvelope):
    data: ProbabilityData


class ConfidenceIntervalData(BaseModel):
    group_by: str | None = None
    group_value: str | None = None
    result: ProportionCI


class ConfidenceIntervalResponse(ApiEnvelope):
    data: ConfidenceIntervalData


class ChiSquareData(BaseModel):
    variable_a: str
    variable_b: str
    is_exploratory: bool
    method: str
    row_labels: list[str]
    col_labels: list[str]
    observed: list[list[int]]
    expected: list[list[float]]
    chi2_statistic: float
    degrees_of_freedom: int
    p_value: float
    p_value_display: str
    log10_p_value: float | None = None
    p_value_underflow: bool
    alpha: float
    decision: str
    cramers_v: float
    assumption_warnings: list[str]
    multiple_testing_note: str
    sample_size: int
    excluded_missing_count: int


class ChiSquareResponse(ApiEnvelope):
    data: ChiSquareData


class MannWhitneyGroupSummary(BaseModel):
    label: str
    n: int
    median: float
    q1: float
    q3: float
    iqr: float


class MannWhitneyData(BaseModel):
    target_metric: str
    groups: dict[str, MannWhitneyGroupSummary]
    u_statistic: float
    p_value: float
    p_value_display: str
    log10_p_value: float | None = None
    p_value_underflow: bool
    alpha: float
    decision: str
    alternative: str
    method: str
    has_ties: bool
    effect_size: float
    effect_size_definition: str
    multiple_testing_note: str
    sample_size: int
    excluded_missing_count: int


class MannWhitneyResponse(ApiEnvelope):
    data: MannWhitneyData


class HistogramBin(BaseModel):
    bin_start: float
    bin_end: float
    count: int


class DistributionData(BaseModel):
    variable: str
    kind: str  # "numeric" or "categorical"
    numeric_summary: dict[str, Any] | None = None
    bins: list[HistogramBin] | None = None
    categories: list[dict[str, Any]] | None = None


class DistributionResponse(ApiEnvelope):
    data: DistributionData


class DatasetPageData(BaseModel):
    items: list[dict[str, Any]]
    page: int
    page_size: int
    total_records: int
    total_pages: int


class DatasetPageResponse(ApiEnvelope):
    data: DatasetPageData


class ColumnMetadata(BaseModel):
    name: str
    dtype: str
    non_missing_count: int
    missing_count: int
    missing_pct: float
    is_leakage: bool


class DatasetMetadataData(BaseModel):
    row_count: int
    column_count: int
    columns: list[ColumnMetadata]
    anomalies: dict[str, int]
    manifest: dict[str, Any] | None = None


class DatasetMetadataResponse(ApiEnvelope):
    data: DatasetMetadataData


class SensitivitySuiteResult(BaseModel):
    sample_size: int
    overall_cancellation: ProportionCI
    by_hotel: list[GroupProportionCI]
    chi_square_hotel: dict[str, Any]
    chi_square_customer_type: dict[str, Any]
    mann_whitney_lead_time: dict[str, Any]


class SensitivityDifferences(BaseModel):
    sample_size_diff: int
    overall_proportion_diff: float
    chi_square_hotel_cramers_v_diff: float
    chi_square_customer_type_cramers_v_diff: float
    mann_whitney_effect_size_diff: float


class SensitivityData(BaseModel):
    deduplication_info: dict[str, int]
    methodological_note: str
    full_dataset: SensitivitySuiteResult
    deduplicated_temporary: SensitivitySuiteResult
    differences: SensitivityDifferences


class SensitivityResponse(ApiEnvelope):
    data: SensitivityData
