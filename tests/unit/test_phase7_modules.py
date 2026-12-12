"""
Unit & Integration Tests for Phase 7 Modules:
1. Module A: Alerts & Investigations (/api/alerts, /api/alerts/{id}, /api/alerts/summary)
2. Module B: Network & Scenarios (/api/network/overview, /api/network/corridors, /api/network/scenarios/evaluate)
3. Module C: UrbanPulse Assistant (/api/assistant/chat, /api/assistant/suggestions)
"""

import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


# ============================================================================
# MODULE A: ALERTS & INVESTIGATIONS TESTS
# ============================================================================

def test_alerts_list_and_summary():
    """Verify alerts endpoint returns real findings, summary counts, and pagination."""
    resp = client.get("/api/alerts")
    assert resp.status_code == 200
    data = resp.json()

    assert "total" in data
    assert "filtered_count" in data
    assert "summary" in data
    assert "alerts" in data
    assert data["total"] > 30

    summary = data["summary"]
    assert summary["total_findings"] == data["total"]
    assert summary["critical_count"] > 0
    assert summary["high_count"] > 0
    assert "severe_injury" in summary["categories_breakdown"]
    assert "vulnerable_road_user" in summary["categories_breakdown"]


def test_alerts_filtering_and_search():
    """Verify category, severity, coordinate, and text search filters."""
    # 1. Filter by category
    resp_vru = client.get("/api/alerts?category=vulnerable_road_user")
    assert resp_vru.status_code == 200
    for a in resp_vru.json()["alerts"]:
        assert a["category"] == "vulnerable_road_user"

    # 2. Filter by severity
    resp_crit = client.get("/api/alerts?severity=critical")
    assert resp_crit.status_code == 200
    for a in resp_crit.json()["alerts"]:
        assert a["severity"] == "critical"

    # 3. Text search
    resp_search = client.get("/api/alerts?search=Ashland")
    assert resp_search.status_code == 200
    for a in resp_search.json()["alerts"]:
        text_blob = f"{a['title']} {a['location']} {a['summary']}".lower()
        assert "ashland" in text_blob

    # 4. Valid coordinates filter
    resp_coords = client.get("/api/alerts?has_coords=true")
    assert resp_coords.status_code == 200
    for a in resp_coords.json()["alerts"]:
        assert a["coordinates_missing"] is False
        assert a["latitude"] is not None
        assert a["longitude"] is not None


def test_alert_investigation_dossier():
    """Verify alert investigation detail view returns measured facts, model scores, and provenance."""
    # Get first alert ID
    list_resp = client.get("/api/alerts?limit=1")
    first_id = list_resp.json()["alerts"][0]["id"]

    resp = client.get(f"/api/alerts/{first_id}")
    assert resp.status_code == 200
    detail = resp.json()

    assert "alert" in detail
    assert "measured_facts" in detail
    assert "model_derived_scores" in detail
    assert "analyst_thresholds" in detail
    assert "contributing_factors" in detail
    assert "audit_recommendations" in detail
    assert "provenance" in detail
    assert "scientific_disclaimer" in detail
    assert "NOT an official emergency" in detail["scientific_disclaimer"]

    # Test nonexistent alert returns 404
    resp_404 = client.get("/api/alerts/ALT-NONEXISTENT-999")
    assert resp_404.status_code == 404


def test_alert_status_update():
    """Verify updating alert status succeeds and rejects invalid values."""
    list_resp = client.get("/api/alerts?limit=1")
    first_id = list_resp.json()["alerts"][0]["id"]

    # Valid status update
    resp_up = client.post(f"/api/alerts/{first_id}/status", json={"status": "under_review", "notes": "Audit initiated"})
    assert resp_up.status_code == 200
    assert resp_up.json()["investigation_status"] == "under_review"

    # Invalid status returns 400
    resp_bad = client.post(f"/api/alerts/{first_id}/status", json={"status": "invalid_fake_status"})
    assert resp_bad.status_code == 400


# ============================================================================
# MODULE B: NETWORK & SCENARIOS TESTS
# ============================================================================

def test_network_overview_and_corridors():
    """Verify OSM network overview returns highway metrics and corridor profiles."""
    resp = client.get("/api/network/overview")
    assert resp.status_code == 200
    data = resp.json()

    assert data["total_network_crashes"] == 49385
    assert data["spatial_edge_match_rate_pct"] == 98.77
    assert len(data["highway_classes"]) >= 5
    assert len(data["top_corridors"]) >= 5
    assert "file_path" in data["osm_graph_artifact"]
    assert len(data["data_limitations"]) >= 2

    # Verify top corridors endpoint
    resp_c = client.get("/api/network/corridors?limit=10")
    assert resp_c.status_code == 200
    corridors = resp_c.json()
    assert len(corridors) <= 10
    names = [c["corridor_name"] for c in corridors]
    assert any("Ashland" in n for n in names)


def test_network_scenario_evaluation():
    """Verify counterfactual what-if scenario evaluation using real Random Forest model."""
    req_payload = {
        "scenario_id": "vz_speed_reduction_5mph",
        "speed_reduction_mph": 5,
        "target_highway_types": ["secondary"],
        "install_median_barrier": False,
    }

    resp = client.post("/api/network/scenarios/evaluate", json=req_payload)
    assert resp.status_code == 200
    res = resp.json()

    assert "scenario_id" in res
    assert "baseline_metrics" in res
    assert "counterfactual_metrics" in res
    assert "outcome" in res
    assert len(res["assumptions"]) >= 3
    assert len(res["methodology_and_limitations"]) >= 2

    outcome = res["outcome"]
    assert outcome["cohort_crashes_count"] > 0
    assert outcome["baseline_avg_injury_probability"] > 0
    assert outcome["counterfactual_avg_injury_probability"] > 0
    # Speed reduction should reduce or maintain injury probability
    assert outcome["counterfactual_avg_injury_probability"] <= outcome["baseline_avg_injury_probability"]


# ============================================================================
# MODULE C: ASSISTANT TESTS
# ============================================================================

def test_assistant_suggestions():
    """Verify assistant suggestions return populated query options."""
    resp = client.get("/api/assistant/suggestions")
    assert resp.status_code == 200
    sugs = resp.json()
    assert len(sugs) >= 5
    for s in sugs:
        assert "id" in s
        assert "title" in s
        assert "query" in s
        assert "category" in s


def test_assistant_grounded_queries():
    """Verify assistant accurately answers specific grounded queries with citations."""
    # 1. Query about model threshold
    resp1 = client.post("/api/assistant/chat", json={"query": "What is the decision threshold and test F1 of the model?"})
    assert resp1.status_code == 200
    res1 = resp1.json()
    assert "0.470" in res1["answer"]
    assert "0.4547" in res1["answer"]
    assert len(res1["citations"]) >= 1

    # 2. Query about prospective pilot sparsity
    resp2 = client.post("/api/assistant/chat", json={"query": "Why is the prospective pilot disabled for dispatch?"})
    assert resp2.status_code == 200
    res2 = resp2.json()
    assert "68.8%" in res2["answer"]
    assert "sparsity" in res2["answer"].lower()

    # 3. Query about row multiplication safety
    resp3 = client.post("/api/assistant/chat", json={"query": "How was the 16,286 row multiplication prevented?"})
    assert resp3.status_code == 200
    res3 = resp3.json()
    assert "cardinality" in res3["answer"].lower()
    assert "16,286" in res3["answer"]

    # 4. Empty query rejection
    resp_empty = client.post("/api/assistant/chat", json={"query": "   "})
    assert resp_empty.status_code == 400
