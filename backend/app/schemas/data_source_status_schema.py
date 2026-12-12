from typing import List, Optional
from pydantic import BaseModel


class DataSourceStatusItem(BaseModel):
    source_id: str
    name: str
    domain: str
    source_type: str  # "Live Municipal API (Socrata)" | "Local Station Extract" | "Local Monitor Extract" | "Static Geometric Network" | "Computed Spatial Panel"
    is_genuinely_live: bool
    live_status: str  # "online" | "snapshot_only" | "unavailable"
    local_file_path: str
    file_exists: bool
    record_count: int
    date_range: str
    freshness_latency_hours: Optional[float] = None
    last_ingestion_utc: Optional[str] = None
    missing_dates_count: int = 0
    data_quality_notes: List[str] = []
    limitations: List[str] = []
    can_refresh: bool
    refresh_endpoint: Optional[str] = None


class SourceRefreshResult(BaseModel):
    source_id: str
    success: bool
    timestamp_utc: str
    message: str
    records_retrieved: Optional[int] = None
    latency_hours: Optional[float] = None


class SourcesOverviewResponse(BaseModel):
    timestamp_utc: str
    total_sources: int
    live_feeds_count: int
    local_snapshots_count: int
    sources: List[DataSourceStatusItem]


class ConnectionCheckResult(BaseModel):
    source_id: str
    name: str
    status: str  # "connected" | "snapshot_verified" | "unavailable" | "file_missing"
    is_live: bool
    success: bool
    timestamp_utc: str
    message: str
    response_time_ms: Optional[float] = None
    record_count: Optional[int] = None
    file_path: Optional[str] = None


class DomainIntegrationItem(BaseModel):
    domain: str
    name: str
    join_type: str
    join_key: str
    total_records: int
    matched_records: int
    unmatched_records: int
    match_rate_pct: float
    output_dataset: str
    status: str  # "verified_intact" | "missing" | "unverified"
    notes: str


class IntegrationStatusResponse(BaseModel):
    timestamp_utc: str
    all_artifacts_intact: bool
    total_base_crashes: int
    domains: List[DomainIntegrationItem]

