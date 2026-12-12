
import os
from pathlib import Path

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
            "Check NOAA_TOKEN and NOAA_STATION_ID in .env"
        )

    params = {
        "datasetid": "GHCND",
        "stationid": station_id,
        "startdate": "2026-05-05",
        "enddate": "2026-10-03",
        "datatypeid": ["PRCP", "TMAX", "TMIN", "AWND"],
        "limit": 1000,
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

    results = response.json().get("results", [])

    print(f"Station: {station_id}")
    print(f"Observation records returned: {len(results)}")

    if not results:
        print("No observations returned. Check the date range and station.")
        return

    for datatype in ["PRCP", "TMAX", "TMIN", "AWND"]:
        records = [r for r in results if r["datatype"] == datatype]
        dates = sorted({r["date"][:10] for r in records})

        print(f"\n{datatype}")
        print(f"  Records: {len(records)}")
        print(f"  Days covered: {len(dates)}")
        print(f"  First date: {dates[0] if dates else 'None'}")
        print(f"  Last date: {dates[-1] if dates else 'None'}")

    print(
        "\nNote: Check whether the API returned 1000 records; "
        "if so, pagination may be necessary."
    )


if __name__ == "__main__":
    main()
