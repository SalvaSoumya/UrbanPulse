from typing import Dict, List, Optional
from pydantic import BaseModel


class ColumnInfoSchema(BaseModel):
    name: str
    dtype: str
    sample_values: List[str]


class DataSourceItem(BaseModel):
    source_id: str
    name: str
    domain: str
    file_path: str
    status: str
    row_count: int
    column_count: int
    columns: List[ColumnInfoSchema]
    date_min: Optional[str] = None
    date_max: Optional[str] = None
    file_size_kb: float
    sha256: str
    sha256_hash: Optional[str] = None
    retrieved_at_utc: str
    error_message: Optional[str] = None


class DataSourcesListResponse(BaseModel):
    total_sources: int
    available_sources: int
    sources: List[DataSourceItem]


class MappingDecisionItem(BaseModel):
    source_column: str
    canonical_column: Optional[str] = None  # None indicates rejection


class MappingApprovalRequest(BaseModel):
    decisions: List[MappingDecisionItem]


class IntegrationRunRequest(BaseModel):
    source_ids: Optional[List[str]] = None
    sync: Optional[bool] = False


class ColumnMappingItem(BaseModel):
    source_column: str
    canonical_column: Optional[str]
    status: str
    match_type: str
    confidence: float
    reason: str
    needs_approval: bool
    is_approved: bool


class JoinStepSchema(BaseModel):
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


class IntegrationResultSchema(BaseModel):
    dataset_name: str
    input_records: int
    output_records: int
    row_multiplication_occurred: bool
    join_steps: List[JoinStepSchema]
    canonical_validation: dict


class WorkflowStateResponse(BaseModel):
    run_id: str
    created_at_utc: str
    updated_at_utc: str
    status: str
    current_stage: str
    selected_source_ids: List[str]
    discovered_sources: List[dict]
    proposed_mappings: List[dict]
    quality_findings: List[dict]
    sources: Optional[List[dict]] = None
    mappings: Optional[List[dict]] = None
    quality_reports: Optional[List[dict]] = None
    join_results: Optional[List[dict]] = None
    integration_results: Optional[dict] = None
    provenance_manifest: Optional[dict] = None
    error_message: Optional[str] = None
