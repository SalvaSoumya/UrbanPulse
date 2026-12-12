
from pathlib import Path

import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[3]

DATA_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "chicago_crashes"
    / "chicago_crashes_sample.csv"
)

REPORT_FILE = (
    PROJECT_ROOT
    / "experiments"
    / "evaluation"
    / "conventional_integration_quality.csv"
)


def evaluate_quality(df):
    """Calculate transparent, reproducible data-quality indicators."""

    required_columns = [
        "crash_record_id",
        "crash_date",
        "posted_speed_limit",
        "weather_condition",
        "lighting_condition",
        "first_crash_type",
        "trafficway_type",
        "injuries_total",
        "latitude",
        "longitude",
    ]

    missing_columns = sorted(set(required_columns) - set(df.columns))

    if missing_columns:
        raise ValueError(f"Missing required columns: {missing_columns}")

    total = len(df)

    if total == 0:
        raise ValueError("Cannot evaluate an empty dataset.")

    missing_cells = int(df.isna().sum().sum())
    total_cells = int(df.shape[0] * df.shape[1])

    duplicate_rows = int(df.duplicated().sum())
    duplicate_ids = int(df["crash_record_id"].duplicated().sum())

    dates = pd.to_datetime(df["crash_date"], errors="coerce")
    lat = pd.to_numeric(df["latitude"], errors="coerce")
    lon = pd.to_numeric(df["longitude"], errors="coerce")

    coordinate_missing = lat.isna() | lon.isna()

    coordinate_valid = (
        lat.between(-90, 90)
        & lon.between(-180, 180)
    )

    required_values_present = df[required_columns].notna().all(axis=1)

    metrics = {
        "records": total,
        "columns": len(df.columns),
        "missing_cells": missing_cells,
        "missing_cell_percentage": round(
            missing_cells / total_cells * 100, 4
        ),
        "duplicate_rows": duplicate_rows,
        "duplicate_crash_ids": duplicate_ids,
        "invalid_timestamps": int(dates.isna().sum()),
        "missing_coordinate_records": int(coordinate_missing.sum()),
        "invalid_coordinate_records": int(
            (~coordinate_missing & ~coordinate_valid).sum()
        ),
        "complete_required_records": int(
            required_values_present.sum()
        ),
    }

    return metrics


def main():
    df = pd.read_csv(DATA_FILE)
    metrics = evaluate_quality(df)

    report = pd.DataFrame(
        [{"integration_method": "conventional", **metrics}]
    )

    REPORT_FILE.parent.mkdir(parents=True, exist_ok=True)
    report.to_csv(REPORT_FILE, index=False)

    print("\n========== CONVENTIONAL DATA QUALITY ==========")

    for metric, value in metrics.items():
        print(f"{metric}: {value}")

    print(f"\nReport saved to: {REPORT_FILE}")


if __name__ == "__main__":
    main()
