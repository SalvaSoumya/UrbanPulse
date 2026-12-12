import time
from pathlib import Path
from typing import Any, Dict, List, Optional
import joblib
import pandas as pd

from backend.app.schemas.prediction_schema import (
    ContributingFactorItem,
    ModelFeatureSchemaItem,
    ModelInfoItem,
    ModelMetricsDetails,
    RetrospectivePredictionRequest,
    RetrospectivePredictionResponse,
)

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class PredictionService:
    def __init__(self, root_dir: Optional[Path] = None):
        self.root_dir = root_dir or PROJECT_ROOT
        self.model_path = self.root_dir / "models" / "urbanpulse_rf_expanded_crash_osm.joblib"
        self._pipeline = None
        self._threshold = 0.47
        self._is_loaded = False
        self._load_model()

    def _load_model(self):
        if self.model_path.exists():
            try:
                data = joblib.load(self.model_path)
                if isinstance(data, dict):
                    self._pipeline = data.get("pipeline")
                    self._threshold = float(data.get("threshold", 0.47))
                else:
                    self._pipeline = data
                self._is_loaded = True
            except Exception as e:
                self._pipeline = None
                self._is_loaded = False

    def get_models_catalog(self) -> List[ModelInfoItem]:
        models: List[ModelInfoItem] = []

        # 1. Retrospective Crash Injury Model (Active)
        retrospective_features: List[ModelFeatureSchemaItem] = [
            ModelFeatureSchemaItem(
                name="first_crash_type",
                label="Primary Collision Manner",
                feature_type="categorical",
                options=[
                    "PARKED MOTOR VEHICLE",
                    "REAR END",
                    "SIDESWIPE SAME DIRECTION",
                    "TURNING",
                    "ANGLE",
                    "FIXED OBJECT",
                    "PEDALCYCLIST",
                    "PEDESTRIAN",
                    "REAR TO FRONT",
                    "SIDESWIPE OPPOSITE DIRECTION",
                ],
                default_value="REAR END",
                description="Primary manner and geometry of the vehicular impact.",
            ),
            ModelFeatureSchemaItem(
                name="trafficway_type",
                label="Roadway Configuration",
                feature_type="categorical",
                options=[
                    "NOT DIVIDED",
                    "DIVIDED - W/MEDIAN (NOT RAISED)",
                    "FOUR WAY",
                    "ONE-WAY",
                    "PARKING LOT",
                    "DIVIDED - W/MEDIAN BARRIER",
                    "OTHER",
                    "T-INTERSECTION",
                    "ALLEY",
                    "UNKNOWN",
                ],
                default_value="DIVIDED - W/MEDIAN (NOT RAISED)",
                description="Physical configuration and separation of roadway lanes.",
            ),
            ModelFeatureSchemaItem(
                name="lighting_condition",
                label="Lighting Condition",
                feature_type="categorical",
                options=[
                    "DAYLIGHT",
                    "DARKNESS, LIGHTED ROAD",
                    "DARKNESS",
                    "DUSK",
                    "DAWN",
                    "UNKNOWN",
                ],
                default_value="DAYLIGHT",
                description="Ambient illumination and street lighting status at collision time.",
            ),
            ModelFeatureSchemaItem(
                name="weather_condition",
                label="Weather Condition",
                feature_type="categorical",
                options=[
                    "CLEAR",
                    "RAIN",
                    "CLOUDY/OVERCAST",
                    "SNOW",
                    "FOG/SMOKE/HAZE",
                    "FREEZING RAIN/DRIZZLE",
                    "UNKNOWN",
                    "OTHER",
                ],
                default_value="CLEAR",
                description="Atmospheric conditions reported at the crash location.",
            ),
            ModelFeatureSchemaItem(
                name="osm_highway_type",
                label="Nearest OSM Roadway Functional Class",
                feature_type="categorical",
                options=[
                    "secondary",
                    "residential",
                    "tertiary",
                    "primary",
                    "motorway",
                    "unclassified",
                    "trunk",
                    "motorway_link",
                ],
                default_value="secondary",
                description="OpenStreetMap functional hierarchy of the nearest road segment.",
            ),
            ModelFeatureSchemaItem(
                name="osm_oneway",
                label="One-Way Street",
                feature_type="boolean",
                default_value=False,
                description="Whether traffic on the matched road segment is unidirectional.",
            ),
            ModelFeatureSchemaItem(
                name="posted_speed_limit",
                label="Posted Speed Limit (mph)",
                feature_type="numeric",
                min_value=5.0,
                max_value=65.0,
                default_value=30,
                description="Legal posted speed limit on the collision roadway segment.",
            ),
            ModelFeatureSchemaItem(
                name="hour",
                label="Hour of Day (0–23)",
                feature_type="numeric",
                min_value=0.0,
                max_value=23.0,
                default_value=14,
                description="Hour in 24-hour military format.",
            ),
            ModelFeatureSchemaItem(
                name="dayofweek",
                label="Day of Week (0=Mon, 6=Sun)",
                feature_type="numeric",
                min_value=0.0,
                max_value=6.0,
                default_value=2,
                description="Day of week (0=Monday, 6=Sunday).",
            ),
            ModelFeatureSchemaItem(
                name="month",
                label="Month (1–12)",
                feature_type="numeric",
                min_value=1.0,
                max_value=12.0,
                default_value=8,
                description="Calendar month of incident.",
            ),
            ModelFeatureSchemaItem(
                name="day",
                label="Day of Month (1–31)",
                feature_type="numeric",
                min_value=1.0,
                max_value=31.0,
                default_value=15,
                description="Calendar day of month.",
            ),
        ]

        models.append(
            ModelInfoItem(
                model_id="rf_retrospective_osm",
                name="Random Forest Injury Severity Classifier (+ OSM Features)",
                tier_name="Retrospective Crash Injury Analysis",
                analysis_type="Retrospective Injury Classification",
                architecture="RandomForestClassifier (300 estimators, deep trees, balanced class weight, ColumnTransformer preprocessor)",
                is_interactive_prediction_ready=self._is_loaded,
                disabled_reason=None if self._is_loaded else "Model artifact not found at models/urbanpulse_rf_expanded_crash_osm.joblib",
                target_variable="injury_occurred = (injuries_total > 0)",
                target_definition="Retrospective conditional probability of any human injury (non-fatal or fatal) resulting from a recorded vehicle collision.",
                decision_threshold=self._threshold,
                metrics=ModelMetricsDetails(
                    f1_score=0.4547,
                    roc_auc=0.7606,
                    precision=0.4262,
                    recall=0.4872,
                    accuracy=0.7937,
                    decision_threshold=self._threshold,
                    sample_fit_count=31535,
                    sample_val_count=7884,
                    sample_test_count=9855,
                ),
                features_schema=retrospective_features,
                scientific_boundary="STRICTLY CONDITIONAL ON CRASH OCCURRENCE: This model evaluates injury likelihood after a collision has already occurred. It is NOT a prospective forecast predicting when or where crashes will occur in the future.",
                limitations=[
                    "Excludes all post-crash outcome fields (ambulance dispatch, damage dollar amounts, death counts) to prevent target leakage.",
                    "OSM road features provide a modest threshold-dependent F1 shift, but do not significantly improve ROC-AUC ranking discrimination (p=0.5710).",
                    "Macro weather covariates offer zero predictive advantage for retrospective injury likelihood.",
                ],
            )
        )

        # 2. Prospective Pilot (Exploratory Only — Prediction Disabled)
        prospective_features: List[ModelFeatureSchemaItem] = [
            ModelFeatureSchemaItem(
                name="grid_lat",
                label="Grid Latitude (0.01°)",
                feature_type="numeric",
                default_value=41.88,
                description="Centroid latitude of the 0.01° spatial cell.",
            ),
            ModelFeatureSchemaItem(
                name="grid_lon",
                label="Grid Longitude (0.01°)",
                feature_type="numeric",
                default_value=-87.63,
                description="Centroid longitude of the 0.01° spatial cell.",
            ),
            ModelFeatureSchemaItem(
                name="crashes_previous_day",
                label="Crashes Recorded Previous Day (t-1)",
                feature_type="numeric",
                default_value=1,
                description="Crash count recorded in the same grid cell on calendar day t-1.",
            ),
            ModelFeatureSchemaItem(
                name="crashes_previous_7_days",
                label="Crashes Recorded Past 7 Days (t-7 to t-1)",
                feature_type="numeric",
                default_value=5,
                description="Cumulative crash count recorded in the same cell across preceding 7 days.",
            ),
            ModelFeatureSchemaItem(
                name="pm25_ug_m3",
                label="Daily PM2.5 Concentration (µg/m³)",
                feature_type="numeric",
                default_value=8.5,
                description="Station PM2.5 measurement on day t-1.",
            ),
        ]

        models.append(
            ModelInfoItem(
                model_id="rf_prospective_pilot",
                name="Prospective Next-Day Crash Occurrence Pilot (0.01° Grid Panel)",
                tier_name="Prospective Crash Occurrence Pilot",
                analysis_type="Prospective Next-Day Occurrence Pilot",
                architecture="RandomForestClassifier (100 estimators, historical spatial/temporal lags)",
                is_interactive_prediction_ready=False,
                disabled_reason="OPERATIONAL DEPLOYMENT DISABLED: High zero-crash sparsity (68.8% zero grid-days) and unobserved Vehicle Miles Traveled (VMT) exposure streams preclude reliable real-time operational dispatching. Maintained strictly for research benchmarking against persistence.",
                target_variable="target_next_day_crash = (crashes_next_day >= 1)",
                target_definition="Binary indicator of whether at least one crash is recorded in the 0.01° grid cell on the next calendar day.",
                decision_threshold=0.38,
                metrics=ModelMetricsDetails(
                    f1_score=0.5639,
                    roc_auc=0.7228,
                    precision=0.4368,
                    recall=0.7952,
                    accuracy=0.6159,
                    decision_threshold=0.38,
                    sample_fit_count=64484,
                    sample_val_count=21266,
                    sample_test_count=21952,
                ),
                features_schema=prospective_features,
                scientific_boundary="EXPLORATORY RESEARCH PILOT ONLY: Evaluated on 5-month panel (May-Oct 2026). While outperforming Persistence (F1: 0.4422, ROC-AUC: 0.5984) and Prevalence (F1: 0.0000, ROC-AUC: 0.5000), spatial sparsity and lack of traffic exposure prevent operational deployment.",
                limitations=[
                    "A zero recorded crash means no crash was filed in the extract, not verified absence of collision.",
                    "Lacks live vehicle volume exposure data (VMT).",
                    "Evaluation window is limited to a single season (May – October 2026).",
                ],
            )
        )

        return models

    def predict_retrospective_injury(self, req: RetrospectivePredictionRequest) -> RetrospectivePredictionResponse:
        t0 = time.perf_counter()

        if not self._is_loaded or self._pipeline is None:
            self._load_model()
            if not self._is_loaded or self._pipeline is None:
                raise RuntimeError("Model pipeline could not be loaded from disk.")

        row_dict = {
            "weather_condition": str(req.weather_condition),
            "lighting_condition": str(req.lighting_condition),
            "first_crash_type": str(req.first_crash_type),
            "trafficway_type": str(req.trafficway_type),
            "osm_highway_type": str(req.osm_highway_type),
            "osm_oneway": bool(req.osm_oneway),
            "posted_speed_limit": int(req.posted_speed_limit),
            "hour": int(req.hour),
            "dayofweek": int(req.dayofweek),
            "month": int(req.month),
            "day": int(req.day),
        }

        df_input = pd.DataFrame([row_dict])

        # Execute scikit-learn pipeline
        probabilities = self._pipeline.predict_proba(df_input)
        prob_injury = float(probabilities[0, 1])
        prediction = 1 if prob_injury >= self._threshold else 0

        # Assess risk tier
        if prob_injury < 0.30:
            risk_tier = "Low"
            label = "No Human Injury Likely"
            explanation = "Model estimates low likelihood of bodily injury. Collision attributes align predominantly with minor property-damage incident profiles."
        elif prob_injury < self._threshold:
            risk_tier = "Moderate (Below Threshold)"
            label = "No Human Injury Likely"
            explanation = f"Estimated injury probability ({prob_injury*100:.1f}%) is below the validated decision threshold ({self._threshold*100:.1f}%). Moderate risk, but classified negative under calibrated protocol."
        elif prob_injury < 0.65:
            risk_tier = "Elevated (Injury Likely)"
            label = "Injury Likely (Non-Fatal / Fatal)"
            explanation = f"Estimated injury probability ({prob_injury*100:.1f}%) exceeds the decision threshold ({self._threshold*100:.1f}%). Collision dynamics suggest significant likelihood of human injury."
        else:
            risk_tier = "High (Severe Impact Risk)"
            label = "Injury Likely (Non-Fatal / Fatal)"
            explanation = f"Estimated injury probability ({prob_injury*100:.1f}%) indicates severe impact risk, characteristic of vulnerable road user collisions or high-speed arterial impacts."

        # Contributing factors based on empirical SHAP rankings
        factors: List[ContributingFactorItem] = []

        # 1. Manner of collision
        if req.first_crash_type in ["PEDESTRIAN", "PEDALCYCLIST"]:
            factors.append(
                ContributingFactorItem(
                    factor_name="Vulnerable Road User Collision",
                    feature_value=req.first_crash_type,
                    influence_direction="increases_injury_risk",
                    impact_level="High",
                    rationale="Pedestrians and pedalcyclists lack protective cabin cages, leading to the highest positive SHAP attribution in the model (calibrated probability >85%).",
                )
            )
        elif req.first_crash_type == "TURNING":
            factors.append(
                ContributingFactorItem(
                    factor_name="Turning Maneuver Conflict",
                    feature_value=req.first_crash_type,
                    influence_direction="increases_injury_risk",
                    impact_level="Moderate",
                    rationale="Crossing-path turning maneuvers introduce angular impact vectors that elevate occupant injury risk relative to baseline.",
                )
            )
        elif req.first_crash_type in ["PARKED MOTOR VEHICLE", "REAR TO FRONT"]:
            factors.append(
                ContributingFactorItem(
                    factor_name="Parked Motor Vehicle Impact" if req.first_crash_type == "PARKED MOTOR VEHICLE" else "Low-Speed Non-Traffic Impact",
                    feature_value=req.first_crash_type,
                    influence_direction="decreases_injury_risk",
                    impact_level="High",
                    rationale="Collisions with stationary parked vehicles or low-impact rear-to-front movements are overwhelmingly property-damage-only incidents (<10% injury rate).",
                )
            )
        elif req.first_crash_type in ["ANGLE", "SIDESWIPE SAME DIRECTION", "SIDESWIPE OPPOSITE DIRECTION", "FIXED OBJECT"]:
            factors.append(
                ContributingFactorItem(
                    factor_name="Glancing or Non-Cabin Penetrating Impact",
                    feature_value=req.first_crash_type,
                    influence_direction="decreases_injury_risk",
                    impact_level="Moderate",
                    rationale="Glancing lateral sideswipes and angle collisions in the Chicago extract show predominantly minor vehicular damage without occupant injury.",
                )
            )

        # 2. Posted Speed Limit
        if req.posted_speed_limit >= 40:
            factors.append(
                ContributingFactorItem(
                    factor_name="Elevated Posted Speed Limit",
                    feature_value=f"{req.posted_speed_limit} mph",
                    influence_direction="increases_injury_risk",
                    impact_level="High",
                    rationale=f"Speed limits >= 40 mph correlate with significantly higher impact momentum and occupant injury severity.",
                )
            )
        elif req.posted_speed_limit <= 25:
            factors.append(
                ContributingFactorItem(
                    factor_name="Low Speed Roadway Zone",
                    feature_value=f"{req.posted_speed_limit} mph",
                    influence_direction="decreases_injury_risk",
                    impact_level="Moderate",
                    rationale="Low-speed urban roads diminish kinetic energy transfer during impact.",
                )
            )

        # 3. Roadway geometry / divider
        if "DIVIDED - W/MEDIAN BARRIER" in req.trafficway_type:
            factors.append(
                ContributingFactorItem(
                    factor_name="Median Physical Barrier",
                    feature_value=req.trafficway_type,
                    influence_direction="decreases_injury_risk",
                    impact_level="Moderate",
                    rationale="Physical median barriers prevent head-on crossovers, mitigating extreme severity outcomes.",
                )
            )

        # 4. OSM road hierarchy
        if req.osm_highway_type in ["secondary", "primary", "trunk", "motorway"]:
            factors.append(
                ContributingFactorItem(
                    factor_name="High-Capacity Arterial Corridor",
                    feature_value=f"OSM {req.osm_highway_type}",
                    influence_direction="increases_injury_risk",
                    impact_level="Moderate",
                    rationale="Primary arterials and secondary roads support continuous higher traffic throughput and conflict densities.",
                )
            )
        elif req.osm_highway_type in ["residential", "tertiary"]:
            factors.append(
                ContributingFactorItem(
                    factor_name="Local Residential Street",
                    feature_value=f"OSM {req.osm_highway_type}",
                    influence_direction="decreases_injury_risk",
                    impact_level="Low",
                    rationale="Residential streets exhibit lower vehicle velocities and higher intersection density.",
                )
            )

        # 5. Lighting
        if req.lighting_condition in ["DARKNESS", "DAWN"]:
            factors.append(
                ContributingFactorItem(
                    factor_name="Subdued Ambient Illumination",
                    feature_value=req.lighting_condition,
                    influence_direction="increases_injury_risk",
                    impact_level="Low",
                    rationale="Unlit darkness or dawn conditions correlate with reduced visibility and delayed driver braking before impact.",
                )
            )
        elif req.lighting_condition == "DARKNESS, LIGHTED ROAD":
            factors.append(
                ContributingFactorItem(
                    factor_name="Lighted Nighttime Corridor",
                    feature_value=req.lighting_condition,
                    influence_direction="decreases_injury_risk",
                    impact_level="Low",
                    rationale="Municipal street lighting illuminates hazards and improves contrast, attenuating nocturnal collision severity relative to unlit roads.",
                )
            )

        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)

        return RetrospectivePredictionResponse(
            model_id="rf_retrospective_osm",
            model_name="Random Forest Injury Severity Classifier (+ OSM Features)",
            prediction=prediction,
            prediction_label=label,
            probability=round(prob_injury, 4),
            probability_percentage=round(prob_injury * 100, 2),
            threshold=self._threshold,
            risk_tier=risk_tier,
            explanation=explanation,
            contributing_factors=factors,
            target_definition="injuries_total > 0 conditional upon a recorded crash occurrence",
            scientific_caveat="This inference measures the conditional injury likelihood of a crash that has occurred. It does NOT predict where or when future crashes will happen.",
            computation_time_ms=elapsed_ms,
        )


prediction_service = PredictionService()
