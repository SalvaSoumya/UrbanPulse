
from pathlib import Path

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]

CRASH_FILE = (
    PROJECT_ROOT / "data" / "processed" / "chicago_crashes_clean.csv"
)
WEATHER_FILE = (
    PROJECT_ROOT / "data" / "raw" / "noaa_weather"
    / "chicago_midway_daily_weather.csv"
)
OUTPUT_FILE = (
    PROJECT_ROOT / "data" / "processed"
    / "chicago_crashes_with_weather.csv"
)


def main():
    if not CRASH_FILE.exists():
        raise FileNotFoundError(f"Crash dataset not found: {CRASH_FILE}")

    if not WEATHER_FILE.exists():
        raise FileNotFoundError(f"Weather dataset not found: {WEATHER_FILE}")

    crashes = pd.read_csv(CRASH_FILE)
    weather = pd.read_csv(WEATHER_FILE)

    # Identify the crash date column.
    possible_dates = ["crash_date", "date", "CRASH_DATE"]
    crash_date_col = next(
        (col for col in possible_dates if col in crashes.columns),
        None,
    )

    if crash_date_col is None:
        raise ValueError(
            f"No recognized crash date column. "
            f"Available columns: {list(crashes.columns)}"
        )

    crashes["integration_date"] = pd.to_datetime(
        crashes[crash_date_col], errors="coerce"
    ).dt.normalize()

    weather["date"] = pd.to_datetime(
        weather["date"], errors="coerce"
    ).dt.normalize()

    weather = weather.dropna(subset=["date"])

    if weather["date"].duplicated().any():
        raise ValueError("Weather dataset contains duplicate dates.")

    weather_columns = [
        "date",
        "precipitation_mm",
        "temperature_max_c",
        "temperature_min_c",
        "average_wind_speed_m_s",
    ]

    weather = weather[weather_columns].rename(
        columns={"date": "integration_date"}
    )

    # Preserve every crash record; unmatched dates remain missing.
    merged = crashes.merge(
        weather,
        on="integration_date",
        how="left",
        validate="many_to_one",
        indicator=True,
    )

    matched = int((merged["_merge"] == "both").sum())
    unmatched = int((merged["_merge"] == "left_only").sum())

    merged["weather_matched"] = (
        merged["_merge"] == "both"
    ).astype(int)

    merged = merged.drop(columns=["_merge"])

    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    merged.to_csv(OUTPUT_FILE, index=False)

    print("Weather integration completed.")
    print(f"Crash records before merge: {len(crashes)}")
    print(f"Records after merge: {len(merged)}")
    print(f"Records matched to weather: {matched}")
    print(f"Records without weather: {unmatched}")
    print(f"Weather match rate: {matched / len(merged):.2%}")
    print(f"Output: {OUTPUT_FILE}")

    print("\nWeather feature missing values:")
    print(
        merged[
            [
                "precipitation_mm",
                "temperature_max_c",
                "temperature_min_c",
                "average_wind_speed_m_s",
            ]
        ].isna().sum()
    )


if __name__ == "__main__":
    main()
