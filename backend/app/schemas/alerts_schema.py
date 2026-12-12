from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AlertItem(BaseModel):
    id: str = Field(..., description="Unique alert identifier")
    title: str = Field(..., description="Short descriptive title of the analytical finding")
    category: str = Field(..., description="Category: severe_injury, vulnerable_road_user, corridor_cluster, disproportionate_risk, reporting_anomaly")
    severity: str = Field(..., description="Severity level: critical, high, moderate")
    timestamp: str = Field(..., description="Date/time of observed event or detection window")
    location: str = Field(..., description="Street or corridor location description")
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    coordinates_missing: bool = False
    crash_record_id: Optional[str] = None
    first_crash_type: Optional[str] = None
    injuries_total: int = 0
    injuries_fatal: int = 0
    posted_speed_limit: Optional[int] = None
    osm_road_name: Optional[str] = None
    osm_highway_type: Optional[str] = None
    weather_condition: Optional[str] = None
    lighting_condition: Optional[str] = None
    model_calibrated_probability: Optional[float] = None
    threshold_exceeded: str = Field(..., description="Specific threshold or statistical criterion exceeded")
    summary: str = Field(..., description="Analytical summary explaining the finding")
    provenance_source: str = Field(..., description="Physical file and record provenance")
    investigation_status: str = Field("active", description="Status: active, under_review, resolved")


class AlertInvestigationDetail(BaseModel):
    alert: AlertItem
    measured_facts: Dict[str, Any]
    model_derived_scores: Dict[str, Any]
    analyst_thresholds: Dict[str, Any]
    contributing_factors: List[Dict[str, Any]]
    audit_recommendations: List[str]
    provenance: Dict[str, Any]
    scientific_disclaimer: str


class AlertStatusUpdateRequest(BaseModel):
    status: str = Field(..., description="New status: active, under_review, resolved")
    notes: Optional[str] = None


class AlertsSummary(BaseModel):
    total_findings: int
    critical_count: int
    high_count: int
    moderate_count: int
    categories_breakdown: Dict[str, int]
    missing_coordinates_count: int
    last_evaluated_utc: str


class AlertsListResponse(BaseModel):
    total: int
    filtered_count: int
    summary: AlertsSummary
    alerts: List[AlertItem]
