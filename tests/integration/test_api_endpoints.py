import pytest
from starlette.testclient import TestClient

from backend.app.main import app

client = TestClient(app)


def test_root_and_health():
    resp_root = client.get("/")
    assert resp_root.status_code == 200
    assert resp_root.json()["project"] == "UrbanPulse"

    resp_health = client.get("/health")
    assert resp_health.status_code == 200
    assert resp_health.json()["status"] == "healthy"


def test_get_city_overview_endpoint():
    response = client.get("/api/analytics/overview")
    assert response.status_code == 200
    data = response.json()

    assert data["total_records"] == 50000
    assert data["eligible_records"] == 49889
    assert data["injury_prevalence_pct"] == 18.07
    assert data["mappable_records_count"] == 49387
    assert len(data["time_series_daily"]) == 158
    assert len(data["time_series_weekly"]) >= 20
    assert len(data["coverage_indicators"]) == 4
    assert len(data["caveats"]) >= 3


def test_get_artifacts_health_endpoint():
    response = client.get("/api/health/artifacts")
    assert response.status_code == 200
    data = response.json()

    assert data["total_tracked"] == 12
    assert data["available_count"] == 12
    assert data["missing_count"] == 0
    assert len(data["artifacts"]) == 12


def test_get_system_health_endpoint():
    response = client.get("/api/health/system")
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "healthy"
    assert data["datasets_ready"] is True
    assert data["artifacts_available"] == 12


def test_get_live_feed_endpoint():
    response = client.get("/api/ingestion/live-feed?limit=15")
    assert response.status_code == 200
    data = response.json()

    assert data["status"] in ["available", "unavailable", "delayed"]
    assert "source_url" in data


def test_spatial_crashes_endpoint():
    response = client.get("/api/spatial/crashes?limit=50")
    assert response.status_code == 200
    data = response.json()

    assert data["total_matching"] == 49385
    assert data["returned_count"] == 50
    assert len(data["points"]) == 50
    assert len(data["caveats"]) >= 2
    assert "historical recorded crashes" in data["caveats"][0].lower()


def test_spatial_crashes_with_filters():
    response = client.get("/api/spatial/crashes?crash_type=REAR%20END&injury_only=true&limit=25")
    assert response.status_code == 200
    data = response.json()

    assert data["returned_count"] == 25
    for pt in data["points"]:
        assert pt["first_crash_type"] == "REAR END"
        assert pt["injury_occurred"] is True


def test_spatial_density_grid_endpoint():
    response = client.get("/api/spatial/density-grid?grid_resolution_deg=0.02")
    assert response.status_code == 200
    data = response.json()

    assert data["grid_resolution_deg"] == 0.02
    assert data["total_cells"] > 0
    assert len(data["cells"]) == data["total_cells"]


def test_spatial_crash_types_endpoint():
    response = client.get("/api/spatial/crash-types")
    assert response.status_code == 200
    data = response.json()

    assert len(data) >= 10
    categories = [item["category"] for item in data]
    assert "PARKED MOTOR VEHICLE" in categories


def test_cross_domain_variables_endpoint():
    response = client.get("/api/analytics/cross-domain-variables")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 9
    var_ids = [v["id"] for v in data]
    assert "posted_speed_limit" in var_ids
    assert "pm25_ug_m3" in var_ids


def test_cross_domain_data_endpoint():
    response = client.get("/api/analytics/cross-domain-data?var_x=posted_speed_limit&var_y=precipitation_mm&limit=100")
    assert response.status_code == 200
    data = response.json()

    assert data["var_x"] == "posted_speed_limit"
    assert data["var_y"] == "precipitation_mm"
    assert data["valid_sample_n"] > 0
    assert "pearson_r" in data
    assert "r_squared" in data
    assert len(data["trendline_points"]) == 2
    assert len(data["sample_points"]) <= 100
    assert len(data["caveats"]) >= 3


def test_column_completeness_endpoint():
    response = client.get("/api/analytics/column-completeness")
    assert response.status_code == 200
    data = response.json()

    assert data["total_rows"] == 49385
    assert data["total_columns"] == 33
    assert len(data["columns"]) == 33


def test_model_explainability_endpoint():
    response = client.get("/api/analytics/model-explainability")
    assert response.status_code == 200
    data = response.json()

    assert "Random Forest" in data["model_name"]
    assert "injury_occurred" in data["target_variable"]
    assert data["is_prospective_forecasting"] is False
    assert len(data["top_features"]) > 0
    assert "test_f1" in data["metrics"]
    assert len(data["scientific_caveats"]) >= 3
    # Validate top feature has SHAP value
    assert data["top_features"][0]["mean_absolute_shap"] > 0

