import time
from starlette.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def test_data_sources_endpoint():
    response = client.get("/api/data-sources/")
    assert response.status_code == 200
    data = response.json()
    assert "total_sources" in data
    assert "available_sources" in data
    assert "sources" in data
    assert len(data["sources"]) >= 4

    sources = {s["source_id"]: s for s in data["sources"]}
    assert "chicago_crashes" in sources
    assert sources["chicago_crashes"]["status"] == "available"
    assert sources["chicago_crashes"]["row_count"] > 0
    assert len(sources["chicago_crashes"]["sha256_hash"]) == 64


def test_integration_workflow_api_flow():
    # 1. Start an asynchronous integration run
    start_resp = client.post("/api/integration/runs", json={"source_ids": ["chicago_crashes", "noaa_weather"]})
    assert start_resp.status_code == 200
    init_state = start_resp.json()
    run_id = init_state["run_id"]
    assert run_id.startswith("run_")
    # Promptly returns in_progress status
    assert init_state["status"] in ("in_progress", "awaiting_approval", "ready_to_integrate")

    # 2. Poll status until discovery and planning completes
    state = client.get(f"/api/integration/runs/{run_id}").json()
    for _ in range(10):
        if state["status"] in ("awaiting_approval", "ready_to_integrate", "failed"):
            break
        time.sleep(0.5)
        state = client.get(f"/api/integration/runs/{run_id}").json()

    assert state["status"] in ("awaiting_approval", "ready_to_integrate")
    assert len(state["sources"]) >= 2
    assert len(state["mappings"]) > 0

    # 3. If awaiting approval, verify gate: cannot execute before approval
    if state["status"] == "awaiting_approval":
        blocked_exec = client.post(f"/api/integration/runs/{run_id}/execute")
        assert blocked_exec.status_code == 400
        assert "awaiting user approval" in blocked_exec.json()["detail"]

        uncertain = [m for m in state["mappings"] if m.get("needs_approval") or m.get("requires_approval")]
        decisions = [
            {"source_column": m["source_column"], "canonical_column": m.get("canonical_column") or m["source_column"]}
            for m in uncertain
        ]
        approve_resp = client.post(f"/api/integration/runs/{run_id}/approve", json={"decisions": decisions})
        assert approve_resp.status_code == 200
        state = approve_resp.json()
        assert state["status"] in ("ready_to_integrate", "approved")

    # 4. Execute integration (asynchronously or synchronously)
    exec_resp = client.post(f"/api/integration/runs/{run_id}/execute")
    assert exec_resp.status_code == 200
    exec_data = exec_resp.json()

    # Poll status until integration join completes
    for _ in range(10):
        if exec_data["status"] in ("completed", "failed"):
            break
        time.sleep(0.5)
        exec_data = client.get(f"/api/integration/runs/{run_id}").json()

    assert exec_data["status"] == "completed"
    assert len(exec_data["join_results"]) > 0

    # 5. Verify repeated execution is safe (idempotent - does not duplicate jobs or error)
    repeat_resp = client.post(f"/api/integration/runs/{run_id}/execute")
    assert repeat_resp.status_code == 200
    repeat_data = repeat_resp.json()
    assert repeat_data["status"] == "completed"

    # 6. Provenance manifest
    prov_resp = client.get(f"/api/integration/runs/{run_id}/provenance")
    assert prov_resp.status_code == 200
    manifest = prov_resp.json()
    assert manifest["run_id"] == run_id
    assert "source_fingerprints" in manifest
    assert "join_operations" in manifest


def test_sync_integration_workflow():
    # Test sync=True query parameter
    start_resp = client.post("/api/integration/runs?sync=true", json={"source_ids": ["chicago_crashes"]})
    assert start_resp.status_code == 200
    state = start_resp.json()
    assert state["status"] in ("awaiting_approval", "ready_to_integrate")


def test_integration_failed_source():
    # Test unavailable primary dataset failure behavior
    start_resp = client.post("/api/integration/runs?sync=true", json={"source_ids": ["nonexistent_dataset"]})
    assert start_resp.status_code == 200
    state = start_resp.json()
    assert state["status"] == "failed"
    assert "unavailable" in (state.get("error_message") or "").lower()
