from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query

from backend.app.schemas.alerts_schema import (
    AlertInvestigationDetail,
    AlertItem,
    AlertsListResponse,
    AlertsSummary,
    AlertStatusUpdateRequest,
)
from backend.app.services.alerts_service import alerts_service

router = APIRouter(prefix="/alerts", tags=["Alerts & Investigations"])


@router.get("", response_model=AlertsListResponse)
def get_alerts(
    category: Optional[str] = Query(None, description="Filter by category"),
    severity: Optional[str] = Query(None, description="Filter by severity (critical, high, moderate)"),
    status: Optional[str] = Query(None, description="Filter by status (active, under_review, resolved)"),
    search: Optional[str] = Query(None, description="Search text in title, location, summary, or ID"),
    has_coords: bool = Query(False, description="Filter to only alerts with valid coordinates"),
    limit: int = Query(50, ge=1, le=200, description="Page limit"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
):
    """
    Search and filter analytical alerts grounded in physical Chicago crash records,
    empirical risk factors, and model threshold exceedances.
    """
    return alerts_service.list_alerts(
        category=category,
        severity=severity,
        status=status,
        search_query=search,
        has_coordinates_only=has_coords,
        limit=limit,
        offset=offset,
    )


@router.get("/summary", response_model=AlertsSummary)
def get_alerts_summary():
    """
    Get aggregated alert counts, severity breakdowns, and coordinate missingness summary.
    """
    return alerts_service.get_alerts_summary()


@router.get("/{alert_id}", response_model=AlertInvestigationDetail)
def get_alert_detail(alert_id: str):
    """
    Retrieve full investigation dossier for a specific alert, including measured physical facts,
    model-derived probabilities, analyst thresholds, and provenance citations.
    """
    detail = alerts_service.get_alert_detail(alert_id)
    if not detail:
        raise HTTPException(status_code=404, detail=f"Alert with ID '{alert_id}' not found.")
    return detail


@router.post("/{alert_id}/status", response_model=AlertItem)
def update_alert_status(alert_id: str, req: AlertStatusUpdateRequest):
    """
    Update the investigation status of an analytical alert (active, under_review, resolved).
    """
    if req.status not in ["active", "under_review", "resolved"]:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{req.status}'. Must be one of: 'active', 'under_review', 'resolved'.",
        )
    updated = alerts_service.update_alert_status(alert_id, req.status)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Alert with ID '{alert_id}' not found.")
    return updated
