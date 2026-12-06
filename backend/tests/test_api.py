"""API integration tests using FastAPI TestClient and deterministic fixtures."""

from __future__ import annotations

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def synthetic_df() -> pd.DataFrame:
    # 40 rows with exact duplicates and clear differences between groups
    return pd.DataFrame(
        {
            "hotel": ["City Hotel"] * 20 + ["Resort Hotel"] * 20,
            "is_canceled": [1] * 15 + [0] * 5 + [1] * 4 + [0] * 16,
            "lead_time": [120] * 15 + [15] * 5 + [90] * 4 + [20] * 16,
            "customer_type": ["Transient"] * 25 + ["Transient-Party"] * 10 + ["Contract"] * 5,
            "deposit_type": ["No Deposit"] * 30 + ["Non Refund"] * 10,
            "market_segment": ["Online TA"] * 25 + ["Direct"] * 15,
            "arrival_date_year": [2016] * 40,
            "arrival_date_month": ["July"] * 40,
            "arrival_date_day_of_month": [15] * 40,
            "adr": [100.0] * 40,
            "adults": [2] * 40,
            "children": [0] * 40,
            "babies": [0] * 40,
            "total_of_special_requests": [1] * 40,
            "reservation_status": ["Canceled"] * 15 + ["Check-Out"] * 5 + ["Canceled"] * 4 + ["Check-Out"] * 16,
            "reservation_status_date": ["2016-07-15"] * 40,
        }
    )


@pytest.fixture
def client(synthetic_df: pd.DataFrame, tmp_path) -> TestClient:
    settings = Settings(
        dataset_path=tmp_path / "unused.csv",
        manifest_path=tmp_path / "unused_manifest.json",
        cors_origins=["http://localhost:3000"],
    )
    app = create_app(settings=settings)
    app.state.dataset = synthetic_df
    app.state.manifest = {"row_count": 40, "column_count": 16}
    return TestClient(app, raise_server_exceptions=False)


def test_health_and_cors(client: TestClient) -> None:
    res = client.get("/health", headers={"Origin": "http://localhost:3000"})
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}
    assert res.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_overview_endpoint(client: TestClient) -> None:
    res = client.get("/api/v1/overview")
    assert res.status_code == 200
    body = res.json()
    assert body["sample_size"] == 40
    assert body["data"]["total_bookings"] == 40
    assert body["data"]["canceled_bookings"] == 19
    assert body["data"]["not_canceled_bookings"] == 21
    assert body["data"]["arrival_date_min"] == "2016-07-15"


def test_probability_and_reject_is_canceled(client: TestClient) -> None:
    res = client.get("/api/v1/probability?group_by=hotel")
    assert res.status_code == 200
    body = res.json()
    assert body["sample_size"] == 40
    assert len(body["data"]["groups"]) == 2

    bad = client.get("/api/v1/probability?is_canceled=1")
    assert bad.status_code == 400


def test_confidence_interval_and_404(client: TestClient) -> None:
    res = client.get("/api/v1/confidence-interval?group_by=hotel&group_value=City%20Hotel")
    assert res.status_code == 200
    assert res.json()["data"]["result"]["trials"] == 20

    missing_val = client.get("/api/v1/confidence-interval?group_by=hotel")
    assert missing_val.status_code == 400

    not_found = client.get("/api/v1/confidence-interval?group_by=hotel&group_value=NonExistent")
    assert not_found.status_code == 404

    bad = client.get("/api/v1/confidence-interval?is_canceled=0")
    assert bad.status_code == 400


def test_chi_square_and_mann_whitney(client: TestClient) -> None:
    chi2 = client.get("/api/v1/hypothesis/chi-square?variable=hotel")
    assert chi2.status_code == 200
    chi2_data = chi2.json()["data"]
    assert chi2_data["sample_size"] == 40
    assert chi2_data["is_exploratory"] is False
    assert "p_value_display" in chi2_data
    assert "cramers_v" in chi2_data

    chi2_exp = client.get("/api/v1/hypothesis/chi-square?variable=deposit_type")
    assert chi2_exp.status_code == 200
    assert chi2_exp.json()["data"]["is_exploratory"] is True

    mw = client.get("/api/v1/hypothesis/mann-whitney")
    assert mw.status_code == 200
    mw_data = mw.json()["data"]
    assert mw_data["sample_size"] == 40
    assert "p_value_display" in mw_data
    assert "effect_size" in mw_data

    assert client.get("/api/v1/hypothesis/chi-square?variable=hotel&is_canceled=1").status_code == 400
    assert client.get("/api/v1/hypothesis/mann-whitney?is_canceled=0").status_code == 400


def test_statistical_insufficiency_returns_422(client: TestClient) -> None:
    # Filtering to single hotel makes chi-square(variable=hotel) degenerate -> 422
    res = client.get("/api/v1/hypothesis/chi-square?variable=hotel&hotel=City%20Hotel")
    assert res.status_code == 422


def test_distributions_and_dataset_pagination_and_metadata(client: TestClient) -> None:
    dist_num = client.get("/api/v1/distributions?variable=lead_time&bins=5")
    assert dist_num.status_code == 200
    assert dist_num.json()["data"]["kind"] == "numeric"
    assert len(dist_num.json()["data"]["bins"]) == 5

    dist_cat = client.get("/api/v1/distributions?variable=hotel")
    assert dist_cat.status_code == 200
    assert dist_cat.json()["data"]["kind"] == "categorical"

    page = client.get("/api/v1/dataset?page=1&page_size=10&hotel=City%20Hotel")
    assert page.status_code == 200
    assert page.json()["data"]["total_records"] == 20
    assert len(page.json()["data"]["items"]) == 10

    meta = client.get("/api/v1/dataset/metadata")
    assert meta.status_code == 200
    assert meta.json()["data"]["row_count"] == 40
    leakage_cols = [c["name"] for c in meta.json()["data"]["columns"] if c["is_leakage"]]
    assert "reservation_status" in leakage_cols


def test_sensitivity_endpoint(client: TestClient) -> None:
    res = client.get("/api/v1/sensitivity/duplicates")
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["deduplication_info"]["original_rows"] == 40
    assert data["deduplication_info"]["deduplicated_rows"] < 40
    assert "differences" in data
    assert "independence" in data["methodological_note"].lower()
    assert "p_value_display" in data["full_dataset"]["chi_square_hotel"]
    assert "p_value_display" in data["full_dataset"]["mann_whitney_lead_time"]


def test_500_error_does_not_leak_stack_trace(tmp_path) -> None:
    settings = Settings(
        dataset_path=tmp_path / "unused.csv",
        manifest_path=tmp_path / "unused.json",
        cors_origins=["http://localhost:3000"],
    )
    app = create_app(settings=settings)
    app.state.dataset = pd.DataFrame({"bad_col": [1]})  # Missing required columns triggers KeyError

    client = TestClient(app, raise_server_exceptions=False)
    res = client.get("/api/v1/overview")
    assert res.status_code == 500
    body = res.json()
    assert body["error"] == "internal_server_error"
    assert "Traceback" not in res.text
    assert str(tmp_path) not in res.text


def test_insights_endpoint(client: TestClient) -> None:
    res = client.get("/api/v1/insights")
    assert res.status_code == 200
    body = res.json()
    assert body["sample_size"] == 40
    assert "insights" in body["data"]
    assert len(body["data"]["insights"]) > 0
    first = body["data"]["insights"][0]
    assert "title" in first
    assert "value" in first
    assert "summary" in first
    assert "detail_href" in first


def test_risk_calculator_endpoint(client: TestClient) -> None:
    # Valid calculation
    res = client.post(
        "/api/v1/risk",
        json={"hotel": "City Hotel", "lead_time": 100, "deposit_type": "No Deposit"},
    )
    assert res.status_code == 200
    data = res.json()["data"]
    assert "proportion" in data
    assert data["risk_level"] in ("rendah", "sedang", "tinggi")
    assert "wilson_ci" in data
    assert data["wilson_ci"]["available"] is True

    # Invalid category returns 400
    bad_res = client.post(
        "/api/v1/risk",
        json={"hotel": "Invalid Hotel", "lead_time": 50},
    )
    assert bad_res.status_code == 400



# ---------------------------------------------------------------------------
# Excel/PDF export
# ---------------------------------------------------------------------------

EXPORT_CASES = [
    ("ringkasan", ""),
    ("insight", ""),
    ("probabilitas", "&confidence_level=0.9"),
    ("uji-hipotesis", ""),
    ("analisis-lead-time", ""),
    ("kalkulator-risiko", "&hotel=City%20Hotel&lead_time=100"),
    ("eksplorasi-dataset", ""),
]


@pytest.mark.parametrize("report,query", EXPORT_CASES)
@pytest.mark.parametrize("fmt,magic", [("xlsx", b"PK"), ("pdf", b"%PDF")])
def test_export_every_report_in_both_formats(client: TestClient, report, query, fmt, magic) -> None:
    response = client.get(f"/api/v1/export/{report}?format={fmt}{query}")
    assert response.status_code == 200, response.text
    assert response.content.startswith(magic)
    assert f'filename="laporan-{report}-' in response.headers["content-disposition"]


def test_export_dataset_sheet_has_filtered_rows_without_leakage_columns(client: TestClient) -> None:
    from io import BytesIO

    from openpyxl import load_workbook

    response = client.get("/api/v1/export/eksplorasi-dataset?format=xlsx&hotel=Resort%20Hotel")
    assert response.status_code == 200
    rows = list(load_workbook(BytesIO(response.content), read_only=True)["Data"].iter_rows(values_only=True))
    header, body = rows[0], rows[1:]
    assert len(body) == 20
    assert "reservation_status" not in header and "reservation_status_date" not in header
    assert {r[header.index("hotel")] for r in body} == {"Resort Hotel"}


def test_export_numbers_match_api(client: TestClient) -> None:
    from io import BytesIO

    from openpyxl import load_workbook

    api = client.get("/api/v1/overview").json()["data"]["hotel_breakdown"]
    response = client.get("/api/v1/export/ringkasan?format=xlsx")
    rows = list(load_workbook(BytesIO(response.content), read_only=True)["Per Hotel"].iter_rows(values_only=True))
    exported = {r[0]: (r[1], r[2], r[4]) for r in rows[3:]}
    for item in api:
        assert exported[item["hotel"]] == (
            item["total_bookings"],
            item["canceled_bookings"],
            pytest.approx(item["cancellation_rate"]),
        )


def test_export_outcome_reports_ignore_is_canceled_filter(client: TestClient) -> None:
    response = client.get("/api/v1/export/probabilitas?format=xlsx&is_canceled=1")
    assert response.status_code == 200


def test_export_validation_errors(client: TestClient) -> None:
    assert client.get("/api/v1/export/kalkulator-risiko?format=pdf").status_code == 400
    assert client.get("/api/v1/export/ringkasan?format=docx").status_code == 422
    assert client.get("/api/v1/export/unknown?format=pdf").status_code == 422
    empty = client.get("/api/v1/export/ringkasan?format=pdf&lead_time_min=999")
    assert empty.status_code == 422
    assert "Tidak ada data" in empty.json()["detail"]
