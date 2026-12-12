
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]

files = {
    "Clean crashes": ROOT / "data/processed/chicago_crashes_clean.csv",
    "Crashes with weather": ROOT / "data/processed/chicago_crashes_with_weather.csv",
    "NOAA weather": ROOT / "data/raw/noaa_weather/chicago_midway_daily_weather.csv",
}


def main():
    for label, path in files.items():
        print(f"\n{'=' * 55}")
        print(label)
        print(f"File exists: {path.exists()}")

        if not path.exists():
            continue

        df = pd.read_csv(path)
        print(f"Rows: {len(df)}")
        print(f"Columns: {list(df.columns)}")

        date_col = next(
            (c for c in ["crash_date", "integration_date", "date"]
             if c in df.columns),
            None,
        )

        if date_col:
            dates = pd.to_datetime(df[date_col], errors="coerce")
            print(f"Earliest date: {dates.min()}")
            print(f"Latest date: {dates.max()}")

        if "weather_matched" in df.columns:
            print("\nWeather match counts:")
            print(df["weather_matched"].value_counts(dropna=False))

            unmatched = df[df["weather_matched"] == 0]
            unmatched_dates = pd.to_datetime(
                unmatched["integration_date"], errors="coerce"
            )

            print("\nUnmatched crash date range:")
            print(f"Earliest: {unmatched_dates.min()}")
            print(f"Latest: {unmatched_dates.max()}")
            print("\nTen example unmatched dates:")
            print(unmatched_dates.dropna().dt.strftime("%Y-%m-%d").head(10).to_list())


if __name__ == "__main__":
    main()
