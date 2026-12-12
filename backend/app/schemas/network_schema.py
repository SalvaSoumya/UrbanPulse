from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class HighwayClassMetric(BaseModel):
    highway_type: str
    total_crashes: int
    injury_crashes: int
    injury_rate_pct: float
    avg_speed_limit_mph: float
    avg_distance_to_edge_m: Optional[float] = None
    one_way_pct: float


class CorridorRiskProfile(BaseModel):
    corridor_name: str
    highway_type: str
    total_crashes: int
    injury_crashes: int
    injury_rate_pct: float
    avg_speed_limit_mph: float
    primary_collision_manner: str
    pedestrian_crashes_count: int
    cyclist_crashes_count: int
    fatal_crashes_count: int


class NetworkOverviewResponse(BaseModel):
    total_network_crashes: int
    spatial_edge_match_rate_pct: float
    total_unique_corridors: int
    highway_classes: List[HighwayClassMetric]
    top_corridors: List[CorridorRiskProfile]
    osm_graph_artifact: Dict[str, Any]
    data_limitations: List[str]


class NetworkScenarioRequest(BaseModel):
    scenario_id: str = Field(..., description="Scenario type identifier")
    target_corridors: Optional[List[str]] = Field(None, description="List of target corridor names, or null for all matching highway types")
    target_highway_types: Optional[List[str]] = Field(None, description="Highway types affected, e.g. ['secondary', 'primary']")
    speed_reduction_mph: int = Field(5, ge=0, le=25, description="Reduction in posted speed limit in mph")
    install_median_barrier: bool = Field(False, description="Whether to simulate physical median barrier addition")
    trafficway_type_override: Optional[str] = Field(None, description="Simulated trafficway type override")


class ScenarioEvaluationOutcome(BaseModel):
    cohort_crashes_count: int
    baseline_avg_injury_probability: float
    counterfactual_avg_injury_probability: float
    probability_reduction_pct: float
    decision_threshold: float = Field(0.47, description="Calibrated decision threshold from model configuration")
    baseline_high_risk_count: int  # Crashes with prob >= threshold (0.47)
    counterfactual_high_risk_count: int
    crashes_shifted_below_threshold: int
    shift_percentage: float


class NetworkScenarioResponse(BaseModel):
    scenario_id: str
    scenario_title: str
    target_description: str
    baseline_metrics: Dict[str, Any]
    counterfactual_metrics: Dict[str, Any]
    outcome: ScenarioEvaluationOutcome
    assumptions: List[str]
    methodology_and_limitations: List[str]
    evaluation_timestamp_utc: str
    model_used: str
