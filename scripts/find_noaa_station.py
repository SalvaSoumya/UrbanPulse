
import os
from pathlib import Path

import requests
from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(PROJECT_ROOT / ".env")

BASE_URL = "https://www.ncei.noaa.gov/cdo-web/api/v2"


def main():
    token = os.getenv("NOAA_TOKEN")

    if not token or token == "your_noaa_token_here":
        raise RuntimeError(
            "Add your actual NOAA token to the root .env file."
        )

    # Approximate Chicago-area bounding box:
    # min latitude, min longitude, max latitude, max longitude.
    params = {
        "datasetid": "GHCND",
        "extent": "41.60,-88.00,42.10,-87.40",
        "startdate": "2026-05-05",
        "enddate": "2026-10-09",
        "limit": 1000,
        "sortfield": "name",
        "sortorder": "asc",
    }

    response = requests.get(
        f"{BASE_URL}/stations",
        headers={"token": token},
        params=params,
        timeout=60,
    )
    response.raise_for_status()

    stations = response.json().get("results", [])

    if not stations:
        print("No stations found for this query.")
        print("We will broaden the search if necessary.")
        return

    print(f"Stations found: {len(stations)}\n")

    for station in stations[:30]:
        print(
            f"ID: {station.get('id')} | "
            f"Name: {station.get('name')} | "
            f"Coverage: {station.get('mindate')} to "
            f"{station.get('maxdate')}"
        )

    print("\nChoose a station only after checking its data coverage.")


if __name__ == "__main__":
    main()
