"""
Unit & Integration Tests for Phase 6 Core Modules:
1. Provenance & Health (/api/health/provenance-overview)
2. Live Data Centre (/api/data-sources/monitoring, /api/data-sources/refresh/{source_id})
3. Prediction Lab (/api/prediction/models, /api/prediction/predict)
"""

import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


# ============================================================================
# MODULE 1: PROVENANCE & HEALTH TESTS
# ============================================================================

def test_provenance_overview_structure_and_integrity():
    """Verify provenance overview returns real dataset inventory, SHA-256 hashes, and pipeline lineage."""
    resp = client.get("/api/health/provenance-overview")
    assert resp.status_code == 200
    data = resp.json()

    # Core top-level fields
    assert "timestamp_utc" in data
    assert "system_status" in data
    assert "inventory" in data
    assert "lineage" in data
    assert "recent_runs" in data
    assert "services" in data
    assert "join_safety_stats" in data

    # 1. Dataset inventory checks
    inventory = data["inventory"]
    assert len(inventory) >= 8, f"Expected at least 8 tracked datasets, found {len(inventory)}"
    for item in inventory:
        assert "name" in item
        assert "category" in item
        assert "file_path" in item
        assert "exists" in item
        assert "status" in item
        if item["exists"]:
            assert item["sha256"] != "", f"SHA-256 must not be empty for existing file: {item['name']}"
            assert len(item["sha256"]) == 64, f"SHA-256 must be 64-char hex string: {item['sha256']}"

    # 2. Pipeline lineage checks (5 stages)
    lineage = data["lineage"]
    assert len(lineage) == 5, f"Expected exactly 5 pipeline stages, found {len(lineage)}"
    stage_names = [stage["stage_name"] for stage in lineage]
    assert "Raw Ingestion & Schema Normalization" in stage_names
    assert "Meteorological Temporal Left-Join" in stage_names
    assert "Prospective Grid-Cell Panel Construction" in stage_names

    # 3. Services checks
    services = data["services"]
    assert len(services) >= 4
    service_names = [s["service_name"] for s in services]
    assert "FastAPI Core Application" in service_names
    assert "ML Model Inference Engine" in service_names

    # 4. Join safety stats
    safety = data["join_safety_stats"]
    assert safety["clean_baseline_join_multiplication"] == 0
    assert safety["synthetic_stress_test_unintended_rows"] > 10000
    assert safety["cardinality_guard_enforced"] is True


# ============================================================================
# MODULE 2: LIVE DATA CENTRE TESTS
# ============================================================================

def test_data_sources_monitoring_audit():
    """Verify live data centre returns accurate source status, distinguishing live vs snapshot."""
    resp = client.get("/api/data-sources/monitoring")
    assert resp.status_code == 200
    data = resp.json()

    assert data["total_sources"] == 4
    assert data["live_feeds_count"] == 1
    assert data["local_snapshots_count"] == 3

    sources_by_id = {s["source_id"]: s for s in data["sources"]}
    assert "chicago_crashes" in sources_by_id
    assert "noaa_weather" in sources_by_id
    assert "openaq_pm25" in sources_by_id
    assert "osm_roads" in sources_by_id

    # Socrata must be genuinely live (status can be online or degraded depending on police latency)
    crashes = sources_by_id["chicago_crashes"]
    assert crashes["is_genuinely_live"] is True
    assert crashes["can_refresh"] is True
    assert crashes["live_status"] in ["online", "degraded"]

    # NOAA must be snapshot only
    weather = sources_by_id["noaa_weather"]
    assert weather["is_genuinely_live"] is False
    assert weather["can_refresh"] is False
    assert weather["live_status"] == "snapshot_only"
    assert len(weather["limitations"]) > 0


def test_data_sources_refresh_actions():
    """Verify refresh endpoint behaves safely and returns truthful responses."""
    # Test refreshing a snapshot-only source
    resp = client.post("/api/data-sources/refresh/noaa_weather")
    assert resp.status_code == 200
    res = resp.json()
    assert res["source_id"] == "noaa_weather"
    assert res["success"] is False  # Honest limitation: cannot pull live NOAA without credentials
    assert "snapshot" in res["message"].lower()

    # Test refreshing nonexistent source returns 404
    resp_404 = client.post("/api/data-sources/refresh/nonexistent_fake_source")
    assert resp_404.status_code == 404

    # Test refreshing genuinely live Chicago crashes source
    resp_live = client.post("/api/data-sources/refresh/chicago_crashes")
    assert resp_live.status_code == 200
    res_live = resp_live.json()
    assert res_live["source_id"] == "chicago_crashes"
    assert res_live["records_retrieved"] >= 0


def test_data_sources_connection_checks():
    """Verify bounded connection probes for live feeds and accessibility checks for local snapshots."""
    # 1. Chicago Crashes (Live Socrata probe)
    resp_crashes = client.post("/api/data-sources/check-connection/chicago_crashes")
    assert resp_crashes.status_code == 200
    data_crashes = resp_crashes.json()
    assert data_crashes["source_id"] == "chicago_crashes"
    assert data_crashes["is_live"] is True
    assert data_crashes["status"] in ["connected", "unavailable"]

    # 2. NOAA Weather (Local snapshot accessibility)
    resp_weather = client.post("/api/data-sources/check-connection/noaa_weather")
    assert resp_weather.status_code == 200
    data_weather = resp_weather.json()
    assert data_weather["source_id"] == "noaa_weather"
    assert data_weather["is_live"] is False
    assert data_weather["status"] == "snapshot_verified"
    assert data_weather["success"] is True
    assert data_weather["record_count"] == 152

    # 3. OpenAQ PM2.5 (Local snapshot accessibility)
    resp_pm25 = client.post("/api/data-sources/check-connection/openaq_pm25")
    assert resp_pm25.status_code == 200
    data_pm25 = resp_pm25.json()
    assert data_pm25["source_id"] == "openaq_pm25"
    assert data_pm25["is_live"] is False
    assert data_pm25["status"] == "snapshot_verified"
    assert data_pm25["success"] is True
    assert data_pm25["record_count"] == 153

    # 4. OSM Roads (Local spatial network dataset accessibility)
    resp_osm = client.post("/api/data-sources/check-connection/osm_roads")
    assert resp_osm.status_code == 200
    data_osm = resp_osm.json()
    assert data_osm["source_id"] == "osm_roads"
    assert data_osm["is_live"] is False
    assert data_osm["status"] == "snapshot_verified"
    assert data_osm["success"] is True
    assert data_osm["record_count"] == 49385

    # 5. Nonexistent source returns 404
    resp_invalid = client.post("/api/data-sources/check-connection/nonexistent_fake_source")
    assert resp_invalid.status_code == 404


def test_data_sources_integration_status():
    """Verify integration status endpoint accurately reports multi-domain join coverage."""
    resp = client.get("/api/data-sources/integration-status")
    assert resp.status_code == 200
    data = resp.json()

    assert data["all_artifacts_intact"] is True
    assert data["total_base_crashes"] == 50000
    assert len(data["domains"]) == 3

    domains_by_id = {d["domain"]: d for d in data["domains"]}
    assert "weather" in domains_by_id
    assert "air_quality" in domains_by_id
    assert "spatial_osm" in domains_by_id

    # Verify weather merge metrics
    weather = domains_by_id["weather"]
    assert weather["total_records"] == 50000
    assert weather["matched_records"] == 48599
    assert weather["unmatched_records"] == 1401
    assert weather["match_rate_pct"] == 97.20
    assert weather["status"] == "verified_intact"

    # Verify air quality merge metrics
    pm25 = domains_by_id["air_quality"]
    assert pm25["total_records"] == 50000
    assert pm25["matched_records"] == 48492
    assert pm25["unmatched_records"] == 1508
    assert pm25["match_rate_pct"] == 96.98
    assert pm25["status"] == "verified_intact"

    # Verify OSM merge metrics
    osm = domains_by_id["spatial_osm"]
    assert osm["total_records"] == 50000
    assert osm["matched_records"] == 49385
    assert osm["unmatched_records"] == 615
    assert osm["match_rate_pct"] == 98.77
    assert osm["status"] == "verified_intact"


def test_data_sources_connection_check_timeout(monkeypatch):
    """Verify live feed connection check gracefully handles network timeouts and exceptions."""
    import requests

    def mock_get(*args, **kwargs):
        raise requests.RequestException("Simulated upstream network timeout")

    monkeypatch.setattr(requests, "get", mock_get)

    resp = client.post("/api/data-sources/check-connection/chicago_crashes")
    assert resp.status_code == 200
    data = resp.json()
    assert data["source_id"] == "chicago_crashes"
    assert data["status"] == "unavailable"
    assert data["success"] is False
    assert "Simulated upstream network timeout" in data["message"]
    assert data["response_time_ms"] is not None


def test_data_sources_connection_check_missing_file(monkeypatch):
    """Verify snapshot connection check gracefully handles missing local files."""
    from pathlib import Path

    orig_exists = Path.exists

    def mock_exists(self):
        if "chicago_midway_daily_weather.csv" in str(self):
            return False
        return orig_exists(self)

    monkeypatch.setattr(Path, "exists", mock_exists)

    resp = client.post("/api/data-sources/check-connection/noaa_weather")
    assert resp.status_code == 200
    data = resp.json()
    assert data["source_id"] == "noaa_weather"
    assert data["status"] == "file_missing"
    assert data["success"] is False
    assert "missing" in data["message"].lower()


def test_data_sources_integration_status_missing_artifact(monkeypatch):
    """Verify integration status reports missing artifact status if processed file is absent."""
    from pathlib import Path

    orig_exists = Path.exists

    def mock_exists(self):
        if "chicago_crashes_weather_pm25.csv" in str(self):
            return False
        return orig_exists(self)

    monkeypatch.setattr(Path, "exists", mock_exists)

    resp = client.get("/api/data-sources/integration-status")
    assert resp.status_code == 200
    data = resp.json()
    assert data["all_artifacts_intact"] is False
    weather = next(d for d in data["domains"] if d["domain"] == "weather")
    assert weather["status"] == "missing"





# ============================================================================
# MODULE 3: PREDICTION LAB TESTS
# ============================================================================

def test_prediction_models_registry():
    """Verify prediction models registry exposes both retrospective classifier and exploratory pilot."""
    resp = client.get("/api/prediction/models")
    assert resp.status_code == 200
    models = resp.json()

    assert len(models) == 2
    model_ids = [m["model_id"] for m in models]
    assert "rf_retrospective_osm" in model_ids
    assert "rf_prospective_pilot" in model_ids

    rf_model = next(m for m in models if m["model_id"] == "rf_retrospective_osm")
    assert rf_model["is_interactive_prediction_ready"] is True
    assert rf_model["decision_threshold"] == 0.47
    assert rf_model["metrics"]["f1_score"] == 0.4547
    assert rf_model["metrics"]["roc_auc"] > 0.70
    assert len(rf_model["features_schema"]) >= 10

    pilot_model = next(m for m in models if m["model_id"] == "rf_prospective_pilot")
    assert pilot_model["is_interactive_prediction_ready"] is False
    assert pilot_model["disabled_reason"] is not None
    assert "68.8%" in pilot_model["disabled_reason"]


def test_prediction_inference_execution():
    """Verify live inference on real Random Forest model pipeline produces calibrated results."""
    # Scenario A: High-risk pedestrian crash
    high_risk_payload = {
        "first_crash_type": "PEDESTRIAN",
        "trafficway_type": "NOT DIVIDED",
        "osm_highway_type": "secondary",
        "osm_oneway": False,
        "posted_speed_limit": 30,
        "weather_condition": "CLEAR",
        "lighting_condition": "DAYLIGHT",
        "hour": 17,
        "dayofweek": 4,
        "month": 10,
        "day": 15,
    }

    resp_a = client.post("/api/prediction/predict", json=high_risk_payload)
    assert resp_a.status_code == 200
    res_a = resp_a.json()

    assert res_a["prediction"] == 1
    assert "Injury Likely" in res_a["prediction_label"]
    assert res_a["probability"] > 0.47  # Must exceed decision threshold
    assert res_a["threshold"] == 0.47
    assert "High" in res_a["risk_tier"]
    assert len(res_a["contributing_factors"]) > 0

    # Scenario B: Low-risk parked motor vehicle crash
    low_risk_payload = {
        "first_crash_type": "PARKED MOTOR VEHICLE",
        "trafficway_type": "NOT DIVIDED",
        "osm_highway_type": "residential",
        "osm_oneway": False,
        "posted_speed_limit": 20,
        "weather_condition": "CLEAR",
        "lighting_condition": "DAYLIGHT",
        "hour": 14,
        "dayofweek": 2,
        "month": 5,
        "day": 10,
    }

    resp_b = client.post("/api/prediction/predict", json=low_risk_payload)
    assert resp_b.status_code == 200
    res_b = resp_b.json()

    assert res_b["prediction"] == 0
    assert "No Human Injury" in res_b["prediction_label"]
    assert res_b["probability"] < 0.47
    assert "Low" in res_b["risk_tier"]



def test_prediction_invalid_model_rejection():
    """Verify that requesting predictions on disabled or invalid models returns an HTTP 400 error."""
    resp = client.post(
        "/api/prediction/predict?model_id=rf_prospective_pilot",
        json={
            "first_crash_type": "PEDESTRIAN",
            "trafficway_type": "NOT DIVIDED",
            "osm_highway_type": "secondary",
            "osm_oneway": False,
            "posted_speed_limit": 30,
            "weather_condition": "CLEAR",
            "lighting_condition": "DAYLIGHT",
            "hour": 17,
            "dayofweek": 4,
            "month": 10,
            "day": 15,
        },
    )
    assert resp.status_code == 400
    assert "not enabled for interactive live predictions" in resp.json()["detail"]

