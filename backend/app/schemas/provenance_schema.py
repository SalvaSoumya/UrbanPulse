from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class DatasetInventoryItem(BaseModel):
    name: str
    category: str
    file_path: str
    exists: bool
    size_bytes: int
    size_formatted: str
    row_count: Optional[int] = None
    column_count: Optional[int] = None
    sha256: str
    status: str  # verified | warning | unavailable
    last_modified: Optional[str] = None
    description: str


class LineageNode(BaseModel):
    step: int
    stage_name: str
    source_datasets: List[str]
    output_dataset: str
    operation: str
    records_in: int
    records_out: int
    cardinality: str
    safety_check: str
    status: str


class JoinOperationSummary(BaseModel):
    step_name: str
    target_domain: str
    join_key: str
    join_type: str
    rows_before: int
    rows_after: int
    matched_rows: int
    unmatched_rows: int
    match_rate_pct: float
    cardinality: str
    row_multiplication_prevented: bool
    assumptions_and_limitations: List[str]


class IntegrationRunRecord(BaseModel):
    run_id: str
    created_at: str
    completed_at: Optional[str] = None
    status: str
    output_file: Optional[str] = None
    total_rows: int
    join_steps_executed: int
    operations: List[JoinOperationSummary]
    mapping_rules_applied: Optional[int] = None
    source_fingerprints: Dict[str, str] = {}


class ServiceHealthItem(BaseModel):
    service_name: str
    status: str  # operational | degraded | unavailable
    latency_ms: float
    details: str


class JoinSafetyStats(BaseModel):
    clean_baseline_crashes_rows: int
    clean_baseline_weather_rows: int
    clean_baseline_join_multiplication: int
    synthetic_duplicate_weather_rows: int
    synthetic_stress_test_unintended_rows: int
    agent_multiplication_prevented: int
    cardinality_guard_enforced: bool
    status_summary: str


class ProvenanceOverviewResponse(BaseModel):
    timestamp_utc: str
    system_status: str
    inventory: List[DatasetInventoryItem]
    lineage: List[LineageNode]
    recent_runs: List[IntegrationRunRecord]
    total_manifests_count: Optional[int] = None
    services: List[ServiceHealthItem]
    join_safety_stats: JoinSafetyStats

