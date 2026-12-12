from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ConfusionMatrixSchema(BaseModel):
    tp: int
    fp: int
    tn: int
    fn: int


class ExperimentAModelSchema(BaseModel):
    tier: str
    feature_group: str
    model: str
    n_features: int
    threshold: float
    test_accuracy: float
    test_precision: float
    test_recall: float
    test_f1: float
    test_roc_auc: float
    test_average_precision: float
    f1_ci_95: List[float]
    roc_auc_ci_95: List[float]
    delta_f1_vs_crash_only: float
    delta_f1_vs_expanded_crash: float
    confusion_matrix: ConfusionMatrixSchema


class ExperimentBModelSchema(BaseModel):
    model: str
    threshold: float
    test_records: int
    test_accuracy: float
    test_precision: float
    test_recall: float
    test_f1: float
    test_roc_auc: float
    test_average_precision: float
    f1_ci_95: List[float]
    roc_auc_ci_95: List[float]
    delta_f1_vs_persistence: Optional[float] = None
    delta_roc_vs_persistence: Optional[float] = None
    confusion_matrix: ConfusionMatrixSchema


class ExperimentBResponseSchema(BaseModel):
    target: str
    spatial_resolution: str
    temporal_resolution: str
    total_panel_rows: int
    test_records: int
    test_positive_rate: float
    exploratory_status: bool
    status_notice: str
    models: List[ExperimentBModelSchema]
    limitations: List[str]


class IntegrationComparisonMetricsSchema(BaseModel):
    approach: str
    accuracy: float
    precision: float
    recall: float
    f1: float
    correctly_mapped: int
    incorrectly_mapped: int
    unmapped: int
    join_success_rate: float
    unmatched_record_rate: float
    duplicate_key_incidents: int
    unintended_row_multiplication: int
    execution_time_seconds: float
    manual_approval_required: bool
    provenance_generated: bool
    details: Optional[str] = None


class EnvironmentalSourceAuditSchema(BaseModel):
    source: str
    spatial_coverage: str
    independent_daily_observations: int
    temporal_range: str
    crash_match_rate_pct: float
    unmatched_crashes: int
    limitation: str


class ResearchEvaluationResponse(BaseModel):
    core_research_question: str
    executive_verdict: Dict[str, Any]
    integration_comparison: List[IntegrationComparisonMetricsSchema]
    environmental_audit: Dict[str, EnvironmentalSourceAuditSchema]
    experiment_a_retrospective: List[ExperimentAModelSchema]
    experiment_b_prospective: ExperimentBResponseSchema
    reproducibility: Dict[str, Any]
    phase5_validation: Optional[Dict[str, Any]] = None
