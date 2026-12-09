"""Tests for stateless custom dataset template download and upload analysis."""

from __future__ import annotations

import base64

from fastapi.testclient import TestClient

from app.main import app


def _encode_b64(raw: bytes) -> str:
    return base64.b64encode(raw).decode("ascii")


def test_download_template_csv_and_reupload_analyze() -> None:
    with TestClient(app) as client:
        tpl_res = client.get("/api/v1/custom-dataset/template?format=csv")
        assert tpl_res.status_code == 200
        assert "text/csv" in tpl_res.headers["content-type"]
        assert "template_dataset_hotel.csv" in tpl_res.headers["content-disposition"]

        res = client.post(
            "/api/v1/custom-dataset/analyze",
            json={
                "filename": "template_dataset_hotel.csv",
                "content_base64": _encode_b64(tpl_res.content),
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["meta"]["stateless"] is True
        data = body["data"]
        assert data["sample_size"] == 24
        assert data["overview"]["total_bookings"] == 24
        assert data["overview"]["canceled_count"] > 0
        assert data["overview"]["not_canceled_count"] > 0
        assert 0.0 <= data["overview"]["cancellation_rate"] <= 1.0
        assert data["lead_time"]["summary"]["available"] is True
        assert len(data["group_probabilities"]["hotel"]) == 2
        assert data["hypothesis_tests"]["chi_square"]["hotel"]["available"] is True
        assert data["hypothesis_tests"]["mann_whitney"]["available"] is True
        assert len(data["preview"]) == 20


def test_download_template_xlsx_and_reupload_analyze() -> None:
    with TestClient(app) as client:
        tpl_res = client.get("/api/v1/custom-dataset/template?format=xlsx")
        assert tpl_res.status_code == 200
        assert "spreadsheetml.sheet" in tpl_res.headers["content-type"]
        assert "template_dataset_hotel.xlsx" in tpl_res.headers["content-disposition"]

        res = client.post(
            "/api/v1/custom-dataset/analyze",
            json={
                "filename": "template_dataset_hotel.xlsx",
                "content_base64": _encode_b64(tpl_res.content),
            },
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["sample_size"] == 24
        assert data["hypothesis_tests"]["mann_whitney"]["available"] is True


def test_upload_rejects_missing_required_columns() -> None:
    bad_csv = b"hotel,is_canceled,lead_time\nCity Hotel,1,30\n"
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/custom-dataset/analyze",
            json={"filename": "bad.csv", "content_base64": _encode_b64(bad_csv)},
        )
        assert res.status_code == 400
        assert "customer_type" in res.json()["detail"]


def test_upload_rejects_invalid_is_canceled_values() -> None:
    bad_csv = (
        b"hotel,is_canceled,lead_time,customer_type,deposit_type,market_segment\n"
        b"City Hotel,2,30,Transient,No Deposit,Online TA\n"
    )
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/custom-dataset/analyze",
            json={"filename": "bad_target.csv", "content_base64": _encode_b64(bad_csv)},
        )
        assert res.status_code == 400
        assert "0" in res.json()["detail"] and "1" in res.json()["detail"]


def test_upload_rejects_negative_lead_time() -> None:
    bad_csv = (
        b"hotel,is_canceled,lead_time,customer_type,deposit_type,market_segment\n"
        b"City Hotel,0,-5,Transient,No Deposit,Online TA\n"
    )
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/custom-dataset/analyze",
            json={"filename": "neg_lead.csv", "content_base64": _encode_b64(bad_csv)},
        )
        assert res.status_code == 400
        assert "negatif" in res.json()["detail"].lower()


def test_upload_rejects_unsupported_extension() -> None:
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/custom-dataset/analyze",
            json={"filename": "notes.txt", "content_base64": _encode_b64(b"hello")},
        )
        assert res.status_code == 400
        assert ".csv" in res.json()["detail"]


def test_upload_single_outcome_handles_hypothesis_gracefully() -> None:
    single_class_csv = (
        b"hotel,is_canceled,lead_time,customer_type,deposit_type,market_segment\n"
        b"Hotel A,0,10,Transient,No Deposit,Direct\n"
        b"Hotel B,0,20,Group,No Deposit,Groups\n"
    )
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/custom-dataset/analyze",
            json={"filename": "single.csv", "content_base64": _encode_b64(single_class_csv)},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["overview"]["canceled_count"] == 0
        assert data["hypothesis_tests"]["chi_square"]["hotel"]["available"] is False
        assert data["hypothesis_tests"]["mann_whitney"]["available"] is False
