from dataclasses import asdict
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, HTTPException, BackgroundTasks
from backend.app.schemas.integration_schema import (
    IntegrationRunRequest,
    MappingApprovalRequest,
    WorkflowStateResponse,
)
from urbanpulse.agents.orchestrator import orchestrator

router = APIRouter(prefix="/integration", tags=["Agent Integration Workflow"])


def state_to_response_dict(state) -> dict:
    d = asdict(state)
    d["sources"] = state.sources
    d["mappings"] = state.mappings
    d["quality_reports"] = state.quality_reports
    d["join_results"] = state.join_results
    return d


@router.post("/runs", response_model=WorkflowStateResponse)
def start_integration_run(
    req: IntegrationRunRequest,
    background_tasks: BackgroundTasks,
    sync: bool = False,
):
    """
    Start a new agent-assisted data integration workflow.
    Creates run promptly, returning real run_id with status 'in_progress'.
    Executes Source Discovery, Schema Mapping, and Quality Validation asynchronously
    via background tasks, pausing at 'awaiting_approval' if uncertain mappings are detected.
    Supports synchronous execution if sync=True.
    """
    try:
        run_state = orchestrator.create_run(source_ids=req.source_ids)
        if sync or req.sync:
            updated_state = orchestrator.start_discovery_job(run_state.run_id)
            return state_to_response_dict(updated_state)
        else:
            run_state.status = "in_progress"
            run_state.current_stage = "discovery"
            background_tasks.add_task(orchestrator.start_discovery_job, run_state.run_id)
            return state_to_response_dict(run_state)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to start integration workflow: {str(exc)}")


@router.get("/runs", response_model=List[WorkflowStateResponse])
def list_integration_runs():
    """List all integration runs executed in the current session."""
    return [state_to_response_dict(r) for r in orchestrator.list_runs()]


@router.get("/runs/{run_id}", response_model=WorkflowStateResponse)
def get_integration_run(run_id: str):
    """Retrieve full workflow state, progress stage, and results for a run."""
    state = orchestrator.get_run(run_id)
    if not state:
        raise HTTPException(status_code=404, detail=f"Integration run '{run_id}' not found.")
    return state_to_response_dict(state)


@router.post("/runs/{run_id}/approve", response_model=WorkflowStateResponse)
def approve_schema_mappings(run_id: str, req: MappingApprovalRequest):
    """
    Human-in-the-loop approval or rejection of proposed candidate schema mappings.
    Transitions state to 'ready_to_integrate' once all uncertain mappings are resolved.
    """
    try:
        decisions_dict = {d.source_column: d.canonical_column for d in req.decisions}
        updated_state = orchestrator.submit_mapping_decisions(run_id, decisions_dict)
        return state_to_response_dict(updated_state)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/runs/{run_id}/execute", response_model=WorkflowStateResponse)
def execute_integration_run(
    run_id: str,
    background_tasks: BackgroundTasks,
    sync: bool = False,
):
    """
    Execute verified multi-domain integration (join execution, cardinality checks,
    row-multiplication prevention, and provenance manifest generation).
    Executes asynchronously in background task, safe against duplicate triggers.
    """
    state = orchestrator.get_run(run_id)
    if not state:
        raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found.")

    if state.status == "in_progress":
        if state.current_stage == "integration":
            return state_to_response_dict(state)
        raise HTTPException(
            status_code=400,
            detail=f"Cannot execute integration while workflow is in stage '{state.current_stage}'. Discovery and validation must complete first.",
        )

    if state.status == "completed":
        return state_to_response_dict(state)

    if state.status == "awaiting_approval":
        raise HTTPException(
            status_code=400,
            detail="Cannot execute integration while uncertain schema mappings are awaiting user approval.",
        )

    if state.status not in ("ready_to_integrate", "completed"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot execute integration in status '{state.status}'. Schema approval is required before execution.",
        )


    try:
        if sync:
            updated_state = orchestrator.start_integration_job(run_id)
            return state_to_response_dict(updated_state)
        else:
            state.status = "in_progress"
            state.current_stage = "integration"
            state.updated_at_utc = datetime.now(timezone.utc).isoformat()
            background_tasks.add_task(orchestrator.start_integration_job, run_id)
            return state_to_response_dict(state)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Integration failed: {str(exc)}")


@router.get("/runs/{run_id}/provenance")
def get_run_provenance(run_id: str):
    """Retrieve the reproducible provenance manifest for an integrated run."""
    state = orchestrator.get_run(run_id)
    if not state:
        raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found.")

    if not state.provenance_manifest:
        raise HTTPException(
            status_code=400,
            detail=f"Run '{run_id}' does not have a provenance manifest yet (Status: {state.status}).",
        )
    return state.provenance_manifest
