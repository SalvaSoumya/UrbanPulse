
from pathlib import Path
import json

import pandas as pd

from urbanpulse.agents.validation_agent import ValidationAgent


PROJECT_ROOT = Path(__file__).resolve().parents[2]

DATA_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "chicago_crashes"
    / "chicago_crashes_sample.csv"
)

OUTPUT_DIR = PROJECT_ROOT / "experiments" / "agent_vs_conventional"
OUTPUT_FILE = OUTPUT_DIR / "validation_agent_result.json"


def main():
    df = pd.read_csv(DATA_FILE)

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

    agent = ValidationAgent()
    result = agent.validate_to_dict(
        df,
        dataset_name="Chicago Traffic Crashes",
        required_columns=required_columns,
    )

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(
        json.dumps(result, indent=2),
        encoding="utf-8",
    )

    print("\n========== VALIDATION AGENT RESULTS ==========")
    print(json.dumps(result, indent=2))
    print(f"\nSaved result to: {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
