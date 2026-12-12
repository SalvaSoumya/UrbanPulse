
from pathlib import Path

import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[3]

RAW_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "chicago_crashes"
    / "chicago_crashes_sample.csv"
)

OUTPUT_DIR = PROJECT_ROOT / "data" / "processed"
OUTPUT_FILE = OUTPUT_DIR / "chicago_crashes_clean.csv"


def prepare_crash_data(input_file=RAW_FILE, output_file=OUTPUT_FILE):
    """Prepare crash records without modifying the original dataset."""

    df = pd.read_csv(input_file)

    # Parse timestamps and identify invalid dates.
    df["crash_date"] = pd.to_datetime(
        df["crash_date"], errors="coerce"
    )

    invalid_dates = int(df["crash_date"].isna().sum())

    # Preserve missingness information before handling injury values.
    df["injuries_total_missing"] = df["injuries_total"].isna()
    df["injuries_fatal_missing"] = df["injuries_fatal"].isna()

    # Missing injury counts are not automatically zero.
    # Keep the original values and use separate imputed columns.
    df["injuries_total_model"] = df["injuries_total"].fillna(
        df["injuries_total"].median()
    )
    df["injuries_fatal_model"] = df["injuries_fatal"].fillna(
        df["injuries_fatal"].median()
    )

    # Keep records with missing coordinates, but flag them.
    df["coordinates_missing"] = (
        df["latitude"].isna() | df["longitude"].isna()
    )

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    df.to_csv(output_file, index=False)

    print("DATA PREPARATION COMPLETE")
    print(f"Records: {len(df)}")
    print(f"Invalid timestamps: {invalid_dates}")
    print(
        "Records with missing coordinates:",
        int(df["coordinates_missing"].sum()),
    )
    print(f"Saved processed data to: {output_file}")


if __name__ == "__main__":
    prepare_crash_data()
