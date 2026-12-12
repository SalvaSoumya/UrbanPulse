import os
import tempfile
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.services.provenance_service import ProvenanceService, provenance_service

client = TestClient(app)


def test_provenance_overview_endpoint_basic():
    """Verify endpoint responds 200 with all structured provenance sections."""
    resp = client.get("/api/health/provenance-overview")
    assert resp.status_code == 200
    data = resp.json()

    assert "inventory" in data
    assert "lineage" in data
    assert "recent_runs" in data
    assert "total_manifests_count" in data
    assert "services" in data
    assert "join_safety_stats" in data
    assert data["total_manifests_count"] >= len(data["recent_runs"])


def test_provenance_force_refresh_fresh_hashing():
    """Verify force_refresh=true triggers a fresh byte-level SHA-256 calculation."""
    # First call with force_refresh=true
    resp = client.get("/api/health/provenance-overview?force_refresh=true")
    assert resp.status_code == 200
    data = resp.json()

    inventory = data["inventory"]
    assert len(inventory) == 10
    for item in inventory:
        assert item["exists"] is True
        assert item["status"] == "verified"
        assert len(item["sha256"]) == 64
        # Verify row and col counts on verified files
        if item["file_path"].endswith(".csv"):
            assert item["row_count"] is not None and item["row_count"] > 0
            assert item["column_count"] is not None and item["column_count"] > 0

    # Specifically check the OSM features matrix row count is 49385
    osm_item = next(i for i in inventory if "chicago_crashes_with_osm_features.csv" in i["file_path"])
    assert osm_item["row_count"] == 49385
    assert osm_item["column_count"] == 33


def test_missing_file_handling_honesty():
    """Verify missing file is handled honestly without crashing or fabricating status."""
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_root = Path(tmpdir)
        # Service initialized with empty root directory where no files exist
        empty_service = ProvenanceService(root_dir=tmp_root)
        inv = empty_service.get_dataset_inventory()

        assert len(inv) == 10
        for item in inv:
            assert item.exists is False
            assert item.status == "unavailable"
            assert item.sha256 == "MISSING"
            assert item.row_count is None
            assert item.column_count is None
            assert item.size_bytes == 0
            assert item.size_formatted == "—"


def test_unreadable_file_handling_honesty():
    """Verify unreadable file (simulated read error) returns warning status and UNREADABLE sha."""
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_root = Path(tmpdir)
        fake_file = tmp_root / "fake_data.csv"
        fake_file.write_text("col1,col2\n1,2\n")

        svc = ProvenanceService(root_dir=tmp_root)
        # Mock open on this file to raise OSError
        orig_open = Path.open
        def mock_open(self, *args, **kwargs):
            if "fake_data" in str(self):
                raise OSError("Simulated hardware I/O read fault")
            return orig_open(self, *args, **kwargs)

        Path.open = mock_open
        try:
            sha, status = svc._compute_sha256(fake_file, force_refresh=True)
            assert sha == "UNREADABLE"
            assert status == "warning"
        finally:
            Path.open = orig_open


def test_lineage_stages_and_record_counts():
    """Verify lineage stages match actual sources, especially Step 4 OSM network join."""
    lineage = provenance_service.get_lineage_graph()
    assert len(lineage) == 5

    step4 = lineage[3]
    assert step4.step == 4
    assert step4.records_in == 50000
    assert step4.records_out == 49385
    assert "615 missing-coordinate rows pruned" in step4.safety_check
    assert step4.status == "verified"


def test_manifest_counts_match_disk():
    """Verify integration run manifests count matches the physical manifests in data/manifests."""
    manifest_dir = Path("data/manifests")
    physical_count = len(list(manifest_dir.glob("manifest_run_*.json")))

    runs, total = provenance_service.get_recent_runs()
    assert total == physical_count
    assert len(runs) == min(25, physical_count)


def test_subsystem_health_genuine_indicators():
    """Verify services list contains all genuine subsystems with honest statuses."""
    services = provenance_service.get_services_health()
    assert len(services) >= 5

    svc_names = {s.service_name: s for s in services}
    assert "FastAPI Core Application" in svc_names
    assert "Crash Analytics & Spatial Service" in svc_names
    assert "ML Model Inference Engine" in svc_names
    assert "Agent Integration Orchestrator" in svc_names
    assert "Local LLM Reasoning Engine (Ollama)" in svc_names

    # Check that FastAPI has operational status
    assert svc_names["FastAPI Core Application"].status == "operational"

    # Check ML model reports operational with 0.47 decision threshold
    ml_svc = svc_names["ML Model Inference Engine"]
    assert ml_svc.status == "operational"
    assert "0.47" in ml_svc.details
