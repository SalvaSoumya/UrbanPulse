from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ModelFeatureSchemaItem(BaseModel):
    name: str
    label: str
    feature_type: str  # "categorical" | "numeric" | "boolean"
    options: Optional[List[str]] = None
    min_value: Optional[float] = None
    max_value: Optional[float] = None
    default_value: Any
    description: str


class ModelMetricsDetails(BaseModel):
    f1_score: float
    roc_auc: float
    precision: float
    recall: float
    accuracy: float
    decision_threshold: float
    sample_fit_count: int
    sample_val_count: int
    sample_test_count: int


class ModelInfoItem(BaseModel):
    model_id: str
    name: str
    tier_name: str
    analysis_type: str  # "Retrospective Injury Classification" | "Prospective Next-Day Occurrence Pilot"
    architecture: str
    is_interactive_prediction_ready: bool
    disabled_reason: Optional[str] = None
    target_variable: str
    target_definition: str
    decision_threshold: float
    metrics: ModelMetricsDetails
    features_schema: List[ModelFeatureSchemaItem]
    scientific_boundary: str
    limitations: List[str]


class RetrospectivePredictionRequest(BaseModel):
    weather_condition: str = Field(..., description="Weather condition at time of crash")
    lighting_condition: str = Field(..., description="Lighting condition at time of crash")
    first_crash_type: str = Field(..., description="Primary manner of collision")
    trafficway_type: str = Field(..., description="Configuration of roadway")
    osm_highway_type: str = Field(..., description="Nearest OpenStreetMap functional road classification")
    osm_oneway: bool = Field(False, description="Whether the nearest roadway is one-way")
    posted_speed_limit: int = Field(30, ge=5, le=65, description="Legal posted speed limit in mph")
    hour: int = Field(14, ge=0, le=23, description="Hour of crash occurrence (0-23)")
    dayofweek: int = Field(2, ge=0, le=6, description="Day of week (0=Mon, 6=Sun)")
    month: int = Field(8, ge=1, le=12, description="Month of crash (1-12)")
    day: int = Field(15, ge=1, le=31, description="Calendar day of month (1-31)")


class ContributingFactorItem(BaseModel):
    factor_name: str
    feature_value: str
    influence_direction: str  # "increases_injury_risk" | "decreases_injury_risk" | "neutral"
    impact_level: str  # "High" | "Moderate" | "Low"
    rationale: str


class RetrospectivePredictionResponse(BaseModel):
    model_id: str
    model_name: str
    prediction: int  # 0 or 1
    prediction_label: str  # "Injury Likely (Non-Fatal / Fatal)" | "No Human Injury Likely"
    probability: float  # e.g. 0.5233
    probability_percentage: float  # 52.33%
    threshold: float  # 0.47
    risk_tier: str  # "Low" | "Moderate" | "Elevated" | "High"
    explanation: str
    contributing_factors: List[ContributingFactorItem]
    target_definition: str
    scientific_caveat: str
    computation_time_ms: float
