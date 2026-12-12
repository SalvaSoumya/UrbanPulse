
from pathlib import Path

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
INPUT_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "chicago_crashes"
    / "chicago_crashes_sample.csv"
)
OUTPUT_DIR = PROJECT_ROOT / "data" / "interim"
REPORT_FILE = OUTPUT_DIR / "chicago_crashes_quality_report.csv"


def main():
    if not INPUT_FILE.exists():
        print(f"Dataset not found: {INPUT_FILE}")
        print("Run scripts/download_data.py first.")
        return

    df = pd.read_csv(INPUT_FILE)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    print("\n========== URBANPULSE DATA QUALITY AUDIT ==========")
    print(f"Dataset shape: {df.shape}")
    print(f"Duplicate rows: {df.duplicated().sum()}")
    print(
        "Duplicate crash IDs:",
        df["crash_record_id"].duplicated().sum(),
    )

    print("\n--- Column data types ---")
    print(df.dtypes.to_string())

    print("\n--- Missing values ---")
    print(df.isna().sum().to_string())

    print("\n--- Coordinate validation ---")
    lat = pd.to_numeric(df["latitude"], errors="coerce")
    lon = pd.to_numeric(df["longitude"], errors="coerce")

    missing_coordinates = (lat.isna() | lon.isna()).sum()
    invalid_coordinates = (
        lat.notna()
        & lon.notna()
        & (
            ~lat.between(-90, 90)
            | ~lon.between(-180, 180)
        )
    ).sum()

    outside_chicago_bbox = (
        lat.notna()
        & lon.notna()
        & ~(
            lat.between(41.6, 42.1)
            & lon.between(-88.0, -87.4)
        )
    ).sum()

    print(f"Rows with missing coordinates: {missing_coordinates}")
    print(f"Rows with invalid global coordinates: {invalid_coordinates}")
    print(f"Rows outside approximate Chicago bounds: {outside_chicago_bbox}")

    print("\n--- Crash date validation ---")
    dates = pd.to_datetime(df["crash_date"], errors="coerce")
    print(f"Invalid dates: {dates.isna().sum()}")
    print(f"Earliest crash date: {dates.min()}")
    print(f"Latest crash date: {dates.max()}")

    print("\n--- Numeric summary ---")
    print(
        df[["posted_speed_limit", "injuries_total", "injuries_fatal"]]
        .describe()
        .to_string()
    )

    report = pd.DataFrame({
        "column": df.columns,
        "data_type": [str(dtype) for dtype in df.dtypes],
        "missing_count": df.isna().sum().values,
        "missing_percentage": (
            df.isna().mean().values * 100
        ).round(2),
        "unique_values": df.nunique(dropna=True).values,
    })

    report.to_csv(REPORT_FILE, index=False)

    print(f"\nQuality report saved to: {REPORT_FILE}")
    print("\nAudit completed successfully.")


if __name__ == "__main__":
    main()
