import json
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import joblib
import pandas as pd

from backend.app.schemas.explainability_schema import (
    FeatureImportanceItem,
    FeatureSummaryItem,
    FeatureSummaryPoint,
    IndividualPredictionExplanation,
    LocalContributionItem,
    ModelExplainabilityResponse,
    ModelMetricsSchema,
)

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class ExplainabilityService:
    def __init__(self, root_dir: Optional[Path] = None):
        self.root_dir = root_dir or PROJECT_ROOT
        self.metrics_path = self.root_dir / "reports" / "shap_reproduced_model_metrics.json"
        self.shap_csv_path = self.root_dir / "reports" / "shap_feature_importance.csv"
        self.shap_values_path = self.root_dir / "reports" / "shap_values_sample.csv"
        self.shap_trans_path = self.root_dir / "reports" / "shap_transformed_sample.csv"
        self.model_path = self.root_dir / "models" / "urbanpulse_rf_expanded_crash_osm.joblib"

    def _clean_feature_name(self, feat_name: str) -> Tuple[str, str]:
        clean_name = feat_name
        group = "Other"
        if feat_name.startswith("categorical__first_crash_type_"):
            clean_name = f"Crash Type: {feat_name.replace('categorical__first_crash_type_', '')}"
            group = "Crash Type"
        elif feat_name.startswith("numeric__"):
            clean_name = f"{feat_name.replace('numeric__', '').replace('_', ' ').title()}"
            group = "Temporal / Speed"
        elif feat_name.startswith("categorical__lighting_condition_"):
            clean_name = f"Lighting: {feat_name.replace('categorical__lighting_condition_', '')}"
            group = "Lighting"
        elif feat_name.startswith("categorical__trafficway_type_"):
            clean_name = f"Roadway: {feat_name.replace('categorical__trafficway_type_', '')}"
            group = "Infrastructure"
        elif "osm" in feat_name:
            clean_name = f"OSM Road: {feat_name.split('_')[-1]}"
            group = "OSM Network"
        elif "weather" in feat_name:
            clean_name = f"Weather: {feat_name.split('_')[-1]}"
            group = "Weather"
        return clean_name, group

    def _load_sample_data(
        self, top_features: List[FeatureImportanceItem]
    ) -> Tuple[Optional[List[FeatureSummaryItem]], Optional[List[IndividualPredictionExplanation]]]:
        if not (self.shap_values_path.exists() and self.shap_trans_path.exists() and self.model_path.exists()):
            return None, None

        try:
            df_shap = pd.read_csv(self.shap_values_path)
            df_trans = pd.read_csv(self.shap_trans_path)
            model_data = joblib.load(self.model_path)

            rf = model_data["pipeline"].named_steps["model"]
            threshold = float(model_data.get("threshold", 0.47))
            probs = rf.predict_proba(df_trans)[:, 1]

            # 1. Genuine SHAP Summary Plot points for top 10 features across the 20 evaluated test records
            summary_items: List[FeatureSummaryItem] = []
            for item in top_features[:10]:
                feat = item.feature
                if feat in df_shap.columns and feat in df_trans.columns:
                    col_vals = df_trans[feat]
                    min_val = float(col_vals.min())
                    max_val = float(col_vals.max())

                    points: List[FeatureSummaryPoint] = []
                    for i in range(len(df_shap)):
                        s_val = float(df_shap.iloc[i][feat])
                        t_val = float(df_trans.iloc[i][feat])
                        norm = (t_val - min_val) / (max_val - min_val) if max_val > min_val else 0.5
                        level = "High" if norm >= 0.66 else ("Low" if norm <= 0.33 else "Medium")

                        points.append(
                            FeatureSummaryPoint(
                                record_id=i + 1,
                                shap_value=round(s_val, 4),
                                feature_value=round(t_val, 3),
                                feature_level_num=round(norm, 2),
                                feature_level=level,
                            )
                        )

                    summary_items.append(
                        FeatureSummaryItem(
                            feature=feat,
                            feature_clean=item.feature_clean,
                            feature_group=item.feature_group,
                            mean_absolute_shap=item.mean_absolute_shap,
                            points=points,
                        )
                    )

            # 2. Genuine Individual Prediction Explanations for the evaluated records
            individual_records: List[IndividualPredictionExplanation] = []
            for i in range(len(df_shap)):
                p = float(probs[i])
                row_trans = df_trans.iloc[i]
                row_shap = df_shap.iloc[i]

                crash_types = [
                    c.replace("categorical__first_crash_type_", "")
                    for c in df_trans.columns
                    if c.startswith("categorical__first_crash_type_") and row_trans[c] == 1.0
                ]
                lightings = [
                    c.replace("categorical__lighting_condition_", "")
                    for c in df_trans.columns
                    if c.startswith("categorical__lighting_condition_") and row_trans[c] == 1.0
                ]
                weathers = [
                    c.replace("categorical__weather_condition_", "")
                    for c in df_trans.columns
                    if c.startswith("categorical__weather_condition_") and row_trans[c] == 1.0
                ]
                roadways = [
                    c.replace("categorical__trafficway_type_", "")
                    for c in df_trans.columns
                    if c.startswith("categorical__trafficway_type_") and row_trans[c] == 1.0
                ]

                abs_shap = row_shap.abs().sort_values(ascending=False)
                top_cols = abs_shap.head(8).index.tolist()

                contribs: List[LocalContributionItem] = []
                for c in top_cols:
                    val = float(row_shap[c])
                    clean_lbl, grp = self._clean_feature_name(c)
                    contribs.append(
                        LocalContributionItem(
                            feature=c,
                            feature_clean=clean_lbl,
                            feature_group=grp,
                            shap_value=round(val, 4),
                            direction="increases_injury_risk" if val > 0 else "decreases_injury_risk",
                        )
                    )

                individual_records.append(
                    IndividualPredictionExplanation(
                        record_id=i + 1,
                        predicted_probability=round(p, 4),
                        classification="Injury Likely (Above Threshold)" if p >= threshold else "No Human Injury Likely",
                        primary_crash_type=crash_types[0] if crash_types else "OTHER",
                        weather=weathers[0] if weathers else "CLEAR",
                        lighting=lightings[0] if lightings else "DAYLIGHT",
                        roadway=roadways[0] if roadways else "NOT DIVIDED",
                        top_contributions=contribs,
                    )
                )

            return summary_items, individual_records
        except Exception:
            return None, None

    def get_explainability_summary(self) -> ModelExplainabilityResponse:
        if not self.metrics_path.exists():
            raise FileNotFoundError(f"Model metrics not found at {self.metrics_path}")
        if not self.shap_csv_path.exists():
            raise FileNotFoundError(f"SHAP feature importance not found at {self.shap_csv_path}")

        with open(self.metrics_path, "r", encoding="utf-8") as f:
            raw_metrics = json.load(f)

        metrics = ModelMetricsSchema(**raw_metrics)

        # Read SHAP CSV
        df = pd.read_csv(self.shap_csv_path)
        top_df = df.head(15)

        features: List[FeatureImportanceItem] = []
        for idx, row in top_df.iterrows():
            feat_name = str(row["feature"])
            clean_name, group = self._clean_feature_name(feat_name)

            features.append(
                FeatureImportanceItem(
                    feature=feat_name,
                    feature_clean=clean_name,
                    feature_group=group,
                    mean_absolute_shap=float(row["mean_absolute_shap"]),
                    importance_rank=len(features) + 1,
                )
            )

        # Load genuine summary distribution points & individual prediction explanations
        summary_plot, ind_predictions = self._load_sample_data(features)

        caveats = [
            "SHAP values measure retrospective feature contribution to the trained Random Forest model; they are NOT causal proof.",
            "This model classifies injury presence (injuries_total > 0) conditional upon a crash having already taken place.",
            "NEVER present or interpret this model as a prospective future-crash risk forecast.",
            "No post-crash outcome fields (such as hospital transport, vehicle damage rating, or death counts) are used as predictors.",
            "Environmental attributes (weather, PM2.5, OSM road features) are external contextual covariates.",
        ]

        return ModelExplainabilityResponse(
            model_name=f"{metrics.model} ({metrics.feature_group})",
            target_variable="injury_occurred (Binary Indicator: injuries_total > 0)",
            target_definition="Retrospective probability of any human injury (non-fatal or fatal) resulting from a recorded vehicle collision.",
            analysis_type="Retrospective Injury Severity Classification",
            dataset_split={
                "train_records": metrics.fit_records,
                "validation_records": metrics.validation_records,
                "test_records": metrics.test_records,
                "total_records": metrics.fit_records + metrics.validation_records + metrics.test_records,
            },
            metrics=metrics,
            top_features=features,
            scientific_caveats=caveats,
            is_prospective_forecasting=False,
            summary_plot=summary_plot,
            individual_predictions=ind_predictions,
        )


explainability_service = ExplainabilityService()
