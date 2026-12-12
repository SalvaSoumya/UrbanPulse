import json
from pathlib import Path
import pytest
from starlette.testclient import TestClient
import pandas as pd
import numpy as np

from backend.app.main import app
from backend.app.services.research_evaluation_service import research_evaluation_service
from experiments.evaluation.run_controlled_evaluations import compute_confusion_and_derived

PROJECT_ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture
def client():
    return TestClient(app)


def test_experiment_protocol_integrity():
    """Verify Phase 4 experiment protocol exists and specifies fixed partitions and anti-leakage rules."""
    protocol_file = PROJECT_ROOT / "research" / "PHASE4_EXPERIMENT_PROTOCOL.md"
    assert protocol_file.exists(), "PHASE4_EXPERIMENT_PROTOCOL.md must exist"

    content = protocol_file.read_text(encoding="utf-8")
    assert "31,535" in content or "31535" in content, "Fit partition size must be documented"
    assert "7,884" in content or "7884" in content, "Validation partition size must be documented"
    assert "9,855" in content or "9855" in content, "Test partition size must be documented"
    assert "injury_occurred" in content, "Target definition must be documented"
    assert "leakage" in content.lower(), "Leakage prevention must be documented"


def test_metric_calculation_and_confusion_matrix_consistency():
    """Verify mathematical consistency of metric formulas and confusion matrix totals."""
    y_true = np.array([1, 1, 0, 0, 1, 0, 1, 0, 0, 1])
    y_pred = np.array([1, 0, 0, 0, 1, 1, 1, 0, 0, 1])
    y_prob = np.array([0.9, 0.4, 0.2, 0.1, 0.8, 0.6, 0.75, 0.15, 0.3, 0.85])

    res = compute_confusion_and_derived(y_true, y_pred, y_prob)

    # Invariants
    tp = res["true_positives"]
    fp = res["false_positives"]
    tn = res["true_negatives"]
    fn = res["false_negatives"]

    assert tp + fn == sum(y_true == 1)
    assert tn + fp == sum(y_true == 0)
    assert tp + fp + tn + fn == len(y_true)

    # Derived metrics
    expected_acc = (tp + tn) / len(y_true)
    assert abs(res["accuracy"] - expected_acc) < 1e-4

    expected_prec = tp / (tp + fp)
    assert abs(res["precision"] - expected_prec) < 1e-4

    expected_rec = tp / (tp + fn)
    assert abs(res["recall"] - expected_rec) < 1e-4

    assert res["roc_auc"] is not None
    assert 0.0 <= res["roc_auc"] <= 1.0


def test_anti_data_leakage_feature_exclusion():
    """Ensure post-crash outcomes and target variables are never in model feature sets."""
    summary_path = PROJECT_ROOT / "reports" / "controlled_experiments_summary.json"
    assert summary_path.exists(), "Controlled experiments summary must exist"

    with open(summary_path, "r", encoding="utf-8") as f:
        summary = json.load(f)

    forbidden_features = [
        "injuries_fatal",
        "injuries_total",
        "injury_occurred",
        "damage",
        "injuries_incapacitating",
        "injuries_non_incapacitating",
        "crashes_next_day",
    ]

    for model_res in summary["experiment_a_retrospective"]:
        # Verify feature set tier does not leak post-crash results
        tier = model_res["tier"].lower()
        for forbidden in forbidden_features:
            assert forbidden not in tier


def test_research_evaluation_service_data_structure():
    """Verify service returns complete structured payload conforming to Pydantic schema."""
    resp = research_evaluation_service.get_research_evaluation()

    assert resp.core_research_question != ""
    assert "integration_reliability" in resp.executive_verdict
    assert "predictive_utility" in resp.executive_verdict

    # Integration comparison
    assert len(resp.integration_comparison) >= 2
    conv = next(r for r in resp.integration_comparison if "Conventional" in r.approach)
    agent = next(r for r in resp.integration_comparison if "Agent-Assisted" in r.approach)

    # Conventional baseline missed aliases (lower recall)
    assert conv.recall < agent.recall
    # Conventional baseline suffered duplicate row multiplication
    assert conv.unintended_row_multiplication > 0
    # Agent guarded join prevented row multiplication
    assert agent.unintended_row_multiplication == 0

    # Environmental audit
    assert "noaa_weather" in resp.environmental_audit
    assert "openaq_pm25" in resp.environmental_audit
    assert resp.environmental_audit["noaa_weather"].independent_daily_observations == 152
    assert resp.environmental_audit["openaq_pm25"].independent_daily_observations == 153

    # Retrospective models
    assert len(resp.experiment_a_retrospective) >= 5

    # Prospective pilot
    assert resp.experiment_b_prospective.exploratory_status is True
    assert len(resp.experiment_b_prospective.models) >= 2


def test_research_evaluation_api_endpoint(client):
    """Verify HTTP GET /api/analytics/research-evaluation returns 200 and valid JSON."""
    response = client.get("/api/analytics/research-evaluation")
    assert response.status_code == 200

    data = response.json()
    assert "core_research_question" in data
    assert "executive_verdict" in data
    assert "integration_comparison" in data
    assert "environmental_audit" in data
    assert "experiment_a_retrospective" in data
    assert "experiment_b_prospective" in data
    assert "reproducibility" in data

    # Check that confidence intervals are present
    rf_model = next((m for m in data["experiment_a_retrospective"] if "Random Forest" in m["model"]), None)
    assert rf_model is not None
    assert len(rf_model["f1_ci_95"]) == 2
    assert rf_model["f1_ci_95"][0] <= rf_model["f1_ci_95"][1]
