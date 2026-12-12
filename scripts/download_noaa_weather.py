
import os
from pathlib import Path

import pandas as pd
import requests
from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(PROJECT_ROOT / ".env")

BASE_URL = "https://www.ncei.noaa.gov/cdo-web/api/v2"


def main():
    token = os.getenv("NOAA_TOKEN")
    station_id = os.getenv("NOAA_STATION_ID")

    if not token or not station_id:
        raise RuntimeError(
            "Set NOAA_TOKEN and NOAA_STATION_ID in the root .env file."
        )

    output_dir = PROJECT_ROOT / "data" / "raw" / "noaa_weather"
    output_dir.mkdir(parents=True, exist_ok=True)

    all_records = []
    offset = 1
    limit = 1000

    while True:
        params = {
            "datasetid": "GHCND",
            "stationid": station_id,
            "startdate": "2026-05-05",
            "enddate": "2026-10-09",
            "datatypeid": ["PRCP", "TMAX", "TMIN", "AWND"],
            "limit": limit,
            "offset": offset,
            "units": "metric",
            "sortfield": "date",
            "sortorder": "asc",
        }

        response = requests.get(
            f"{BASE_URL}/data",
            headers={"token": token},
            params=params,
            timeout=60,
        )
        response.raise_for_status()

        payload = response.json()
        records = payload.get("results", [])
        all_records.extend(records)

        print(f"Retrieved {len(records)} records (offset {offset})")

        if len(records) < limit:
            break

        offset += limit

    if not all_records:
        raise RuntimeError("NOAA returned no weather observations.")

    df = pd.DataFrame(all_records)
    df["date"] = pd.to_datetime(df["date"]).dt.date

    # NOAA's metric response reports precipitation in mm,
    # temperatures in °C, and wind speed in m/s.
    df["value"] = pd.to_numeric(df["value"], errors="coerce")

    # Convert long-form observations into one row per date.
    weather = df.pivot_table(
        index="date",
        columns="datatype",
        values="value",
        aggfunc="mean",
    ).reset_index()

    weather.columns.name = None
    weather = weather.rename(
        columns={
            "PRCP": "precipitation_mm",
            "TMAX": "temperature_max_c",
            "TMIN": "temperature_min_c",
            "AWND": "average_wind_speed_m_s",
        }
    )

    weather["date"] = pd.to_datetime(weather["date"])
    weather = weather.sort_values("date").reset_index(drop=True)

    output_path = output_dir / "chicago_midway_daily_weather.csv"
    weather.to_csv(output_path, index=False)

    print("\nWeather dataset saved.")
    print(f"Path: {output_path}")
    print(f"Rows: {len(weather)}")
    print(f"Columns: {list(weather.columns)}")
    print("\nMissing values:")
    print(weather.isna().sum())
    print("\nPreview:")
    print(weather.head())
    print("\nDate range:", weather["date"].min(), "to", weather["date"].max())


if __name__ == "__main__":
    main()
