import pytest
from urbanpulse.agents.orchestrator import WorkflowOrchestrator


def test_orchestrator_lifecycle():
    orch = WorkflowOrchestrator()
    run_state = orch.create_run(source_ids=["chicago_crashes", "noaa_weather", "openaq_pm25", "osm_roads"])

    assert run_state.run_id is not None
    assert run_state.status == "created"
    assert run_state.current_stage == "init"

    # Stage 1: Discovery & Planning
    state_after_plan = orch.run_discovery_and_planning(run_state.run_id)
    assert len(state_after_plan.sources) >= 4
    assert len(state_after_plan.mappings) > 0
    assert len(state_after_plan.quality_reports) > 0

    # If uncertain mappings exist, status should pause at awaiting_approval
    uncertain = [m for m in state_after_plan.mappings if m.get("requires_approval")]
    if uncertain:
        assert state_after_plan.status == "awaiting_approval"
        # Submit approval for all uncertain mappings
        decisions = {m["source_column"]: m.get("canonical_column") or m["source_column"] for m in uncertain}
        state_after_approval = orch.submit_mapping_decisions(run_state.run_id, decisions)
        assert state_after_approval.status in ("ready_to_integrate", "approved")
    else:
        assert state_after_plan.status in ("ready_to_integrate", "approved")

    # Stage 2: Execution of Integration
    final_state = orch.execute_integration(run_state.run_id)
    assert final_state.status == "completed"
    assert final_state.current_stage in ("completed", "provenance")
    assert final_state.provenance_manifest is not None
    assert final_state.provenance_manifest["run_id"] == run_state.run_id
    assert "source_fingerprints" in final_state.provenance_manifest
    assert len(final_state.join_results) > 0


def test_orchestrator_handles_invalid_run_id():
    orch = WorkflowOrchestrator()
    with pytest.raises(ValueError):
        orch.run_discovery_and_planning("non_existent_run_12345")


def test_orchestrator_partial_source_failure_resilience():
    orch = WorkflowOrchestrator()
    # Request an unavailable source alongside real sources
    run_state = orch.create_run(source_ids=["chicago_crashes", "fake_non_existent_source"])
    state = orch.run_discovery_and_planning(run_state.run_id)

    fake_source = next((s for s in state.sources if s.get("source_id") == "fake_non_existent_source"), None)
    assert fake_source is not None
    assert fake_source["status"] == "unavailable"
