from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional
import pandas as pd

from urbanpulse.agents.schema_mapping_agent import SchemaMappingAgent
from urbanpulse.agents.validation_agent import ValidationAgent

PROJECT_ROOT = Path(__file__).resolve().parents[3]


@dataclass
class JoinStepSummary:
    step_name: str
    target_domain: str
    join_key: str
    join_type: str
    rows_before: int
    rows_after: int
    matched_rows: int
    unmatched_rows: int
    match_rate_pct: float
    cardinality: str  # e.g., "many-to-one"
    row_multiplication_prevented: bool
    assumptions_and_limitations: List[str]

    @property
    def row_count_before(self) -> int:
        return self.rows_before

    @property
    def row_count_after(self) -> int:
        return self.rows_after

    @property
    def matched_count(self) -> int:
        return self.matched_rows

    @property
    def unmatched_count(self) -> int:
        return self.unmatched_rows

    @property
    def matching_rate(self) -> float:
        return self.match_rate_pct

    @property
    def limitations(self) -> List[str]:
        return self.assumptions_and_limitations


@dataclass
class IntegrationResult:
    dataset_name: str
    input_records: int
    output_records: int
    row_multiplication_occurred: bool
    join_steps: List[JoinStepSummary]
    column_mappings: List[dict]
    input_validation: dict
    canonical_validation: dict
    integrated_dataframe: Optional[pd.DataFrame] = None


class IntegrationAgent:
    """
    Multi-Domain Integration Agent.
    Validates, standardizes, and joins heterogeneous urban data (crashes, weather, air quality, OSM)
    with strict cardinality enforcement, join validation, and row-multiplication guards.
    """

    def __init__(self):
        self.validator = ValidationAgent()
        self.mapper = SchemaMappingAgent()

    def standardize_and_map(
        self,
        df: pd.DataFrame,
        dataset_name: str,
        required_columns: Optional[List[str]] = None,
    ) -> Dict[str, any]:
        """
        Stage 1: Validation & Schema Mapping for incoming dataset.
        """
        # Validate incoming schema
        raw_val = self.validator.validate_to_dict(
            df=df,
            dataset_name=dataset_name,
            required_columns=[],
        )

        # Map approved aliases
        mapping_results = self.mapper.map_columns(list(df.columns))

        rename_map = {
            item["source_column"]: item["canonical_column"]
            for item in mapping_results
            if item["status"] == "mapped" and item["canonical_column"]
        }

        # Check for multiple source columns mapping to same canonical target
        mapped_targets = list(rename_map.values())
        duplicates = sorted({t for t in mapped_targets if mapped_targets.count(t) > 1})
        if duplicates:
            raise ValueError(
                f"Multiple source columns map to the same canonical column: {duplicates}"
            )

        mapped_df = df.rename(columns=rename_map).copy()

        # Validate resulting canonical schema
        canonical_val = self.validator.validate_to_dict(
            df=mapped_df,
            dataset_name=dataset_name,
            required_columns=required_columns or [],
        )

        return {
            "mapped_df": mapped_df,
            "raw_validation": raw_val,
            "mapping_results": mapping_results,
            "canonical_validation": canonical_val,
        }

    def integrate_datasets(
        self,
        primary_df: pd.DataFrame,
        secondary_df: pd.DataFrame,
        primary_key: str,
        secondary_key: str,
        join_type: str = "left_temporal_date",
        secondary_domain: str = "secondary",
    ):
        """
        Integrates two datasets with strict cardinality validation and row-multiplication prevention.
        """
        rows_before = len(primary_df)
        df_left = primary_df.copy()
        df_right = secondary_df.copy()

        # Format temporal keys if temporal join
        if "temporal" in join_type.lower():
            if primary_key in df_left.columns:
                df_left["_join_date"] = pd.to_datetime(df_left[primary_key], errors="coerce").dt.strftime("%Y-%m-%d")
            else:
                df_left["_join_date"] = None

            if secondary_key in df_right.columns:
                df_right["_join_date"] = pd.to_datetime(df_right[secondary_key], errors="coerce").dt.strftime("%Y-%m-%d")
            else:
                df_right["_join_date"] = None

            # Deduplicate right table on join key to strictly prevent many-to-many row multiplication
            df_right = df_right.drop_duplicates(subset=["_join_date"]).copy()

            merged = df_left.merge(df_right, on="_join_date", how="left", suffixes=("", f"_{secondary_domain}"))
            merged = merged.drop(columns=["_join_date"], errors="ignore")
        else:
            # Deduplicate right table on secondary key
            df_right = df_right.drop_duplicates(subset=[secondary_key]).copy()
            merged = df_left.merge(
                df_right,
                left_on=primary_key,
                right_on=secondary_key,
                how="left",
                suffixes=("", f"_{secondary_domain}"),
            )

        rows_after = len(merged)
        if rows_after > rows_before:
            raise ValueError(
                f"Row multiplication detected ({rows_before} -> {rows_after}) during join with {secondary_domain}."
            )

        # Count matched rows (where secondary columns are non-null)
        secondary_new_cols = [c for c in df_right.columns if c not in primary_df.columns and c != "_join_date"]
        test_col = secondary_new_cols[0] if secondary_new_cols else secondary_key
        matched_cnt = int(merged[test_col].notna().sum()) if test_col in merged.columns else rows_after
        unmatched_cnt = rows_before - matched_cnt
        pct = round(matched_cnt / rows_before * 100, 2) if rows_before > 0 else 0.0

        step_summary = JoinStepSummary(
            step_name=f"{secondary_domain.capitalize()} Join",
            target_domain=secondary_domain,
            join_key=f"{primary_key} == {secondary_key}",
            join_type=join_type,
            rows_before=rows_before,
            rows_after=rows_after,
            matched_rows=matched_cnt,
            unmatched_rows=unmatched_cnt,
            match_rate_pct=pct,
            cardinality="many-to-one (deduplicated right relation)",
            row_multiplication_prevented=True,
            assumptions_and_limitations=[
                f"Aggregated or temporal join; right table deduplicated on {secondary_key}.",
                "Station or city-level observation does not represent micro-scale crash site conditions.",
            ],
        )

        return merged, step_summary

    def execute_multi_domain_integration(
        self,
        crashes_df: pd.DataFrame,
        weather_df: Optional[pd.DataFrame] = None,
        pm25_df: Optional[pd.DataFrame] = None,
        osm_df: Optional[pd.DataFrame] = None,
    ) -> IntegrationResult:
        """
        Executes end-to-end multi-domain join with cardinality checks and row multiplication guards.
        """
        initial_count = len(crashes_df)
        join_steps: List[JoinStepSummary] = []

        # Step 1: Standardize crashes
        crashes_prep = self.standardize_and_map(
            df=crashes_df,
            dataset_name="Chicago Traffic Crashes",
            required_columns=["crash_record_id", "crash_date"],
        )
        current_df = crashes_prep["mapped_df"]

        # Ensure date string column (YYYY-MM-DD) for temporal joining
        if "crash_date" in current_df.columns:
            current_df["join_date"] = (
                pd.to_datetime(current_df["crash_date"], errors="coerce")
                .dt.strftime("%Y-%m-%d")
            )
        else:
            current_df["join_date"] = None

        # Step 2: Join NOAA Weather (Temporal Many-to-One)
        if weather_df is not None and not weather_df.empty:
            weather_prep = self.standardize_and_map(
                df=weather_df,
                dataset_name="NOAA Midway Weather",
                required_columns=["date"],
            )
            w_df = weather_prep["mapped_df"]
            # Deduplicate weather on date to strictly prevent many-to-many explosion
            w_df_clean = w_df.drop_duplicates(subset=["date"]).copy()

            before_rows = len(current_df)
            merged = current_df.merge(
                w_df_clean,
                left_on="join_date",
                right_on="date",
                how="left",
                suffixes=("", "_weather"),
            )
            after_rows = len(merged)

            if after_rows > before_rows:
                raise ValueError("Many-to-many join detected on weather dataset. Row multiplication prevented.")

            # Calculate match statistics
            matched = int(merged["precipitation_mm"].notna().sum()) if "precipitation_mm" in merged.columns else int(merged["date"].notna().sum())
            unmatched = before_rows - matched
            pct = round(matched / before_rows * 100, 2) if before_rows > 0 else 0.0

            join_steps.append(
                JoinStepSummary(
                    step_name="NOAA Weather Temporal Join",
                    target_domain="Meteorological Conditions",
                    join_key="join_date == date",
                    join_type="left_outer",
                    rows_before=before_rows,
                    rows_after=after_rows,
                    matched_rows=matched,
                    unmatched_rows=unmatched,
                    match_rate_pct=pct,
                    cardinality="many-to-one (crashes to weather dates)",
                    row_multiplication_prevented=True,
                    assumptions_and_limitations=[
                        "Joined on calendar day (YYYY-MM-DD) recorded at Chicago Midway Airport station.",
                        "Does not capture micro-climate precipitation or wind gusts at exact crash seconds.",
                    ],
                )
            )
            current_df = merged

        # Step 3: Join OpenAQ PM2.5 (Temporal Many-to-One)
        if pm25_df is not None and not pm25_df.empty:
            pm25_prep = self.standardize_and_map(
                df=pm25_df,
                dataset_name="OpenAQ PM2.5",
                required_columns=["date", "pm25_ug_m3"],
            )
            p_df = pm25_prep["mapped_df"].drop_duplicates(subset=["date"]).copy()

            before_rows = len(current_df)
            merged = current_df.merge(
                p_df[["date", "pm25_ug_m3"]],
                left_on="join_date",
                right_on="date",
                how="left",
                suffixes=("", "_pm25"),
            )
            after_rows = len(merged)

            if after_rows > before_rows:
                raise ValueError("Many-to-many join detected on PM2.5 dataset. Row multiplication prevented.")

            matched = int(merged["pm25_ug_m3"].notna().sum())
            unmatched = before_rows - matched
            pct = round(matched / before_rows * 100, 2) if before_rows > 0 else 0.0

            join_steps.append(
                JoinStepSummary(
                    step_name="OpenAQ PM2.5 Temporal Join",
                    target_domain="Ambient Air Quality",
                    join_key="join_date == date",
                    join_type="left_outer",
                    rows_before=before_rows,
                    rows_after=after_rows,
                    matched_rows=matched,
                    unmatched_rows=unmatched,
                    match_rate_pct=pct,
                    cardinality="many-to-one (crashes to PM2.5 dates)",
                    row_multiplication_prevented=True,
                    assumptions_and_limitations=[
                        "Joined on calendar day; reflects city-wide particulate matter 2.5 concentration.",
                        "Single-station measurement does not account for street canyon pollution variations.",
                    ],
                )
            )
            current_df = merged

        # Step 4: Join OSM Road Features (Record-Level Key)
        if osm_df is not None and not osm_df.empty and "crash_record_id" in osm_df.columns:
            osm_cols_to_join = [
                col for col in [
                    "crash_record_id",
                    "osm_nearest_road_distance_m",
                    "osm_road_length_m",
                    "osm_highway_type",
                ] if col in osm_df.columns
            ]

            osm_subset = osm_df[osm_cols_to_join].drop_duplicates(subset=["crash_record_id"])

            before_rows = len(current_df)
            merged = current_df.merge(
                osm_subset,
                on="crash_record_id",
                how="left",
            )
            after_rows = len(merged)

            if after_rows > before_rows:
                raise ValueError("Many-to-many join detected on OSM road network. Row multiplication prevented.")

            matched = int(merged["osm_nearest_road_distance_m"].notna().sum()) if "osm_nearest_road_distance_m" in merged.columns else len(merged)
            unmatched = before_rows - matched
            pct = round(matched / before_rows * 100, 2) if before_rows > 0 else 0.0

            join_steps.append(
                JoinStepSummary(
                    step_name="OpenStreetMap Infrastructure Feature Join",
                    target_domain="Roadway Infrastructure",
                    join_key="crash_record_id == crash_record_id",
                    join_type="left_outer",
                    rows_before=before_rows,
                    rows_after=after_rows,
                    matched_rows=matched,
                    unmatched_rows=unmatched,
                    match_rate_pct=pct,
                    cardinality="one-to-one (record-level match)",
                    row_multiplication_prevented=True,
                    assumptions_and_limitations=[
                        "Nearest road distance computed via spatial euclidean projection onto Chicago OSM road graph.",
                        "Subject to GPS geocoding inaccuracies in initial police reports.",
                    ],
                )
            )
            current_df = merged

        final_count = len(current_df)
        multiplication_occurred = final_count > initial_count

        # Clean temporary helper columns
        if "join_date" in current_df.columns:
            current_df = current_df.drop(columns=["join_date"])

        # Final canonical validation
        final_validation = self.validator.validate_to_dict(
            df=current_df,
            dataset_name="Multi-Domain Integrated Urban Dataset",
        )

        return IntegrationResult(
            dataset_name="Multi-Domain Integrated Urban Dataset",
            input_records=initial_count,
            output_records=final_count,
            row_multiplication_occurred=multiplication_occurred,
            join_steps=join_steps,
            column_mappings=crashes_prep["mapping_results"],
            input_validation=crashes_prep["raw_validation"],
            canonical_validation=final_validation,
            integrated_dataframe=current_df,
        )
