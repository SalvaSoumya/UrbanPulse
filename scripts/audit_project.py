
from pathlib import Path
import json
import pandas as pd

# UrbanPulse: Consolidated project data audit
ROOT = Path(__file__).resolve().parents[1]
REPORT_DIR = ROOT / "reports"
REPORT_DIR.mkdir(parents=True, exist_ok=True)

DATASETS = {
    "raw_crashes": "data/raw/chicago_crashes/chicago_crashes_sample.csv",
    "clean_crashes": "data/processed/chicago_crashes_clean.csv",
    "crashes_weather": "data/processed/chicago_crashes_with_weather.csv",
    "crashes_weather_pm25": "data/processed/chicago_crashes_weather_pm25.csv",
    "spatial_ready": "data/processed/chicago_crashes_spatial_ready.csv",
    "crashes_osm": "data/processed/chicago_crashes_with_osm.csv",
    "crashes_osm_features": "data/processed/chicago_crashes_with_osm_features.csv",
    "pm25_raw": "data/raw/openaq/chicago_pm25_daily.csv",
    "weather_raw": "data/raw/noaa_weather/chicago_midway_daily_weather.csv",
}

records = []
print("=" * 65)
print("URBANPULSE — CONSOLIDATED DATA AUDIT")
print("=" * 65)
print("Project:", ROOT)

for name, relative_path in DATASETS.items():
    path = ROOT / relative_path

    if not path.exists():
        print(f"\n[MISSING] {name}: {relative_path}")
        records.append({
            "dataset": name,
            "path": relative_path,
            "status": "MISSING",
            "rows": None,
            "columns": None,
            "duplicate_rows": None,
            "missing_cells": None,
            "missing_percent": None,
            "column_names": None,
        })
        continue

    try:
        df = pd.read_csv(path, low_memory=False)

        missing_cells = int(df.isna().sum().sum())
        total_cells = int(df.shape[0] * df.shape[1])

        row = {
            "dataset": name,
            "path": relative_path,
            "status": "OK",
            "rows": len(df),
            "columns": len(df.columns),
            "duplicate_rows": int(df.duplicated().sum()),
            "missing_cells": missing_cells,
            "missing_percent": round(
                100 * missing_cells / total_cells, 3
            ) if total_cells else 0,
            "column_names": ", ".join(map(str, df.columns)),
        }
        records.append(row)

        print(f"\n[OK] {name}")
        print(f"  Shape: {df.shape}")
        print(f"  Duplicate rows: {row['duplicate_rows']}")
        print(f"  Missing cells: {missing_cells} ({row['missing_percent']}%)")
        print(f"  Columns: {list(df.columns)}")

    except Exception as exc:
        print(f"\n[ERROR] {name}: {exc}")
        records.append({
            "dataset": name,
            "path": relative_path,
            "status": f"ERROR: {exc}",
            "rows": None,
            "columns": None,
            "duplicate_rows": None,
            "missing_cells": None,
            "missing_percent": None,
            "column_names": None,
        })

report = pd.DataFrame(records)
csv_path = REPORT_DIR / "urbanpulse_project_audit.csv"
json_path = REPORT_DIR / "urbanpulse_project_audit.json"

report.to_csv(csv_path, index=False)

summary = {
    "project_root": str(ROOT),
    "datasets_checked": len(DATASETS),
    "datasets_found": int((report["status"] == "OK").sum()),
    "datasets_missing": int((report["status"] == "MISSING").sum()),
    "datasets_with_errors": int(
        report["status"].astype(str).str.startswith("ERROR").sum()
    ),
    "datasets": records,
}

with open(json_path, "w", encoding="utf-8") as file:
    json.dump(summary, file, indent=2, default=str)

print("\n" + "=" * 65)
print("AUDIT COMPLETE")
print("=" * 65)
print("Datasets checked:", len(DATASETS))
print("Found:", summary["datasets_found"])
print("Missing:", summary["datasets_missing"])
print("Errors:", summary["datasets_with_errors"])
print("CSV report:", csv_path)
print("JSON report:", json_path)
