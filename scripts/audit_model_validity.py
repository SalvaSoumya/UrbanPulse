
from pathlib import Path
import json
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"
REPORTS.mkdir(parents=True, exist_ok=True)

DATA_PATH = ROOT / "data/processed/chicago_crashes_with_osm_features.csv"
OUTPUT_PATH = REPORTS / "urbanpulse_model_validity_audit.json"

print("=" * 70)
print("URBANPULSE — MODEL VALIDITY AUDIT")
print("=" * 70)

if not DATA_PATH.exists():
    raise FileNotFoundError(f"Dataset not found: {DATA_PATH}")

df = pd.read_csv(DATA_PATH, low_memory=False)

# 1. Dataset overview
print("\n1. DATASET OVERVIEW")
print("Shape:", df.shape)
print("Duplicate rows:", int(df.duplicated().sum()))

date_col = "crash_date"
target_col = "injuries_total"

if date_col in df.columns:
    dates = pd.to_datetime(df[date_col], errors="coerce")
    print("Invalid/missing timestamps:", int(dates.isna().sum()))
    print("Date range:", str(dates.min()), "to", str(dates.max()))
else:
    dates = None
    print("WARNING: crash_date column not found")

# 2. Target-label audit
print("\n2. TARGET-LABEL AUDIT")
if target_col not in df.columns:
    raise ValueError(f"Required target column missing: {target_col}")

injuries = pd.to_numeric(df[target_col], errors="coerce")
eligible = injuries.notna()

print("Total records:", len(df))
print("Missing injury labels:", int((~eligible).sum()))
print("Eligible labeled records:", int(eligible.sum()))

target = (injuries[eligible] > 0).astype(int)
print("No-injury records:", int((target == 0).sum()))
print("Injury records:", int((target == 1).sum()))
print("Injury prevalence:", round(float(target.mean()), 4))

# 3. Potential direct target leakage
print("\n3. POTENTIAL TARGET LEAKAGE")
target_related = [
    col for col in df.columns
    if any(term in col.lower() for term in [
        "injuries_total", "injuries_fatal", "injuries_incapacitating",
        "injuries_non_incapacitating", "injuries_reported_not_evident",
        "injuries_no_indication"
    ])
]
print("Target-related columns — DO NOT use as predictors:")
for col in target_related:
    print(" -", col)

# 4. Feature availability review
print("\n4. FEATURE AVAILABILITY REVIEW")

post_event_or_identifier_fields = [
    "crash_record_id",
    "injuries_total",
    "injuries_fatal",
    "injuries_total_missing",
    "injuries_fatal_missing",
    "injuries_total_model",
    "injuries_fatal_model",
    "coordinates_missing",
    "weather_matched",
    "pm25_matched",
    "integration_date",
]

present_risk_fields = [
    col for col in post_event_or_identifier_fields
    if col in df.columns
]
print("Review before using these as predictors:")
for col in present_risk_fields:
    print(" -", col)

environmental_fields = [
    col for col in df.columns
    if any(term in col.lower() for term in [
        "precipitation", "temperature", "wind", "pm25"
    ])
]
print("\nEnvironmental features needing timing review:")
for col in environmental_fields:
    print(" -", col)

print(
    "NOTE: Daily weather and PM2.5 aggregates may contain readings "
    "recorded after an individual crash."
)

# 5. Missingness report for important fields
print("\n5. FEATURE MISSINGNESS")
feature_candidates = [
    "posted_speed_limit",
    "weather_condition",
    "lighting_condition",
    "first_crash_type",
    "trafficway_type",
    "precipitation_mm",
    "temperature_max_c",
    "temperature_min_c",
    "average_wind_speed_m_s",
    "pm25_ug_m3",
    "osm_highway_type",
    "osm_road_name",
    "osm_lanes",
    "osm_maxspeed",
    "osm_oneway",
    "osm_road_length_m",
]

missingness = {}
for col in feature_candidates:
    if col in df.columns:
        count = int(df[col].isna().sum())
        missingness[col] = {
            "missing_count": count,
            "missing_percent": round(100 * count / len(df), 3),
        }
        print(
            f"{col}: {count} missing "
            f"({missingness[col]['missing_percent']}%)"
        )

# 6. Chronological split feasibility
print("\n6. CHRONOLOGICAL SPLIT REVIEW")
split_summary = {}

if dates is not None:
    valid_dates = dates.dropna().sort_values()
    if len(valid_dates):
        n = len(valid_dates)
        fit_end = valid_dates.iloc[int(n * 0.64) - 1]
        validation_end = valid_dates.iloc[int(n * 0.80) - 1]

        split_summary = {
            "valid_timestamps": int(len(valid_dates)),
            "fit_end": str(fit_end),
            "validation_end": str(validation_end),
            "test_start": str(valid_dates.iloc[int(n * 0.80)]),
        }

        print("Approximate 64/16/20 chronological boundaries:")
        print("Fit ends:", fit_end)
        print("Validation ends:", validation_end)
        print("Test starts:", split_summary["test_start"])

        print(
            "NOTE: These are audit boundaries only. They do not replace "
            "the actual notebook split or validate its fitted preprocessing."
        )

# 7. Save the consolidated audit
report = {
    "dataset": str(DATA_PATH.relative_to(ROOT)),
    "shape": list(df.shape),
    "duplicate_rows": int(df.duplicated().sum()),
    "target": {
        "column": target_col,
        "labeled_records": int(eligible.sum()),
        "missing_labels": int((~eligible).sum()),
        "injury_prevalence": round(float(target.mean()), 6),
    },
    "target_related_columns": target_related,
    "review_before_prediction_fields": present_risk_fields,
    "environmental_features_requiring_timing_review": environmental_fields,
    "missingness": missingness,
    "chronological_audit_boundaries": split_summary,
    "limitations": [
        "This audit does not retrain models.",
        "This audit does not prove that any feature is leakage-free.",
        "Daily environmental aggregates may include post-crash observations.",
        "The target represents injury occurrence among recorded crashes, "
        "not whether a crash will occur.",
        "The audit boundaries do not verify the notebook's actual split."
    ],
}

with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2, default=str)

print("\n" + "=" * 70)
print("MODEL VALIDITY AUDIT COMPLETE")
print("Report saved to:", OUTPUT_PATH)
print("=" * 70)
