
from pathlib import Path

import pandas as pd
import requests

DATA_URL = "https://data.cityofchicago.org/resource/85ca-t3if.json"

PROJECT_ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = PROJECT_ROOT / "data" / "raw" / "chicago_crashes"
OUTPUT_FILE = OUTPUT_DIR / "chicago_crashes_sample.csv"


def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    params = {
        "$limit": 50000,
        "$order": "crash_date DESC",
        "$select": (
            "crash_record_id,crash_date,posted_speed_limit,"
            "weather_condition,lighting_condition,"
            "first_crash_type,trafficway_type,"
            "injuries_total,injuries_fatal,latitude,longitude"
        ),
    }

    print("Connecting to the official Chicago data portal...")

    try:
        response = requests.get(
            DATA_URL,
            params=params,
            timeout=60,
        )
        response.raise_for_status()

        records = response.json()

        if not records:
            print("No records returned. Please check the API query.")
            return

        df = pd.DataFrame(records)
        df.to_csv(OUTPUT_FILE, index=False)

        print("\nDOWNLOAD SUCCESSFUL")
        print(f"Records downloaded: {len(df)}")
        print(f"Columns: {len(df.columns)}")
        print(f"Saved to: {OUTPUT_FILE}")

        print("\nFirst five records:")
        print(df.head().to_string(index=False))

        print("\nMissing values per column:")
        print(df.isna().sum().to_string())

    except requests.RequestException as error:
        print(f"Download failed: {error}")
    except ValueError as error:
        print(f"Could not parse the API response: {error}")


if __name__ == "__main__":
    main()
