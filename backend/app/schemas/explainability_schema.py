from typing import Dict, List, Optional
from pydantic import BaseModel


class FeatureImportanceItem(BaseModel):
    feature: str
    feature_clean: str
    feature_group: str
    mean_absolute_shap: float
    importance_rank: int


class ModelMetricsSchema(BaseModel):
    feature_group: str
    model: str
    n_features: int
    fit_records: int
    validation_records: int
    test_records: int
    selected_threshold: float
    validation_f1: float
    test_accuracy: float
    test_precision: float
    test_recall: float
    test_f1: float
    test_roc_auc: float
    test_average_precision: float


class FeatureSummaryPoint(BaseModel):
    record_id: int
    shap_value: float
    feature_value: float
    feature_level_num: float  # 0.0 (low) to 1.0 (high)
    feature_level: str  # "Low" | "Medium" | "High"


class FeatureSummaryItem(BaseModel):
    feature: str
    feature_clean: str
    feature_group: str
    mean_absolute_shap: float
    points: List[FeatureSummaryPoint]


class LocalContributionItem(BaseModel):
    feature: str
    feature_clean: str
    feature_group: str
    shap_value: float
    direction: str  # "increases_injury_risk" | "decreases_injury_risk"


class IndividualPredictionExplanation(BaseModel):
    record_id: int
    predicted_probability: float
    classification: str
    primary_crash_type: str
    weather: str
    lighting: str
    roadway: str
    top_contributions: List[LocalContributionItem]


class ModelExplainabilityResponse(BaseModel):
    model_name: str
    target_variable: str
    target_definition: str
    analysis_type: str  # "Retrospective Injury Severity Classification"
    dataset_split: Dict[str, int]
    metrics: ModelMetricsSchema
    top_features: List[FeatureImportanceItem]
    scientific_caveats: List[str]
    is_prospective_forecasting: bool = False
    summary_plot: Optional[List[FeatureSummaryItem]] = None
    individual_predictions: Optional[List[IndividualPredictionExplanation]] = None
