from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DateCountItem(BaseModel):
    date: str = Field(..., description="Timestamp or date string (YYYY-MM-DD)")
    count: int = Field(..., description="Recorded crash count")


class CategoryCountItem(BaseModel):
    category: str = Field(..., description="Category label")
    count: int = Field(..., description="Total occurrences")
    percentage: float = Field(..., description="Percentage of total categorized records")


class CoverageItem(BaseModel):
    name: str = Field(..., description="Domain source name")
    matched_count: int = Field(..., description="Number of crashes successfully enriched")
    total_count: int = Field(..., description="Total records evaluated")
    coverage_pct: float = Field(..., description="Percentage enriched")
    notes: str = Field(..., description="Methodological notes and limitations")


class OverviewAnalyticsResponse(BaseModel):
    total_records: int
    eligible_records: int
    injury_records_count: int
    injury_prevalence_pct: float
    fatal_injury_count: int
    missing_injury_records: int
    mappable_records_count: int
    mappable_pct: float
    missing_coordinates_count: int
    date_min: str
    date_max: str
    latest_recorded_event: str
    time_series_daily: List[DateCountItem]
    time_series_weekly: List[DateCountItem]
    time_series_monthly: List[DateCountItem]
    top_crash_types: List[CategoryCountItem]
    coverage_indicators: List[CoverageItem]
    available_artifacts_count: int
    total_tracked_artifacts: int
    dataset_source: str
    computed_at_utc: str
    caveats: List[str]


class ComparisonSignal(BaseModel):
    last_24h_count: int
    prev_24h_count: int
    change_pct: Optional[float] = None
    signal_level: str  # "stable", "warning", "info"
    message: str


class LiveFeedResponse(BaseModel):
    status: str  # "available", "unavailable", "delayed"
    fetched_at_utc: Optional[str] = None
    record_count: int = 0
    latest_source_event: Optional[str] = None
    source_latency_hours: Optional[float] = None
    is_stale: bool = False
    injury_rate_pct: Optional[float] = None
    comparison_signal: Optional[ComparisonSignal] = None
    error_message: Optional[str] = None
    source_url: str
    recent_records: List[Dict[str, Any]] = []


class ArtifactItem(BaseModel):
    name: str
    path: str
    exists: bool
    size_kb: Optional[float] = None
    description: str


class ArtifactsHealthResponse(BaseModel):
    total_tracked: int
    available_count: int
    missing_count: int
    artifacts: List[ArtifactItem]
