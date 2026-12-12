
from pathlib import Path
import json
import time

import pandas as pd

from urbanpulse.agents.schema_mapping_agent import AgentSchemaMapping


PROJECT_ROOT = Path(__file__).resolve().parents[2]
OUTPUT_FILE = (
    PROJECT_ROOT
    / "experiments"
    / "agent_vs_conventional"
    / "mapping_comparison.csv"
)

# Synthetic schema with known intended mappings.
# These aliases are test cases, not additional real observations.
TEST_SCHEMAS = [
    {
        "schema_id": "schema_1",
        "columns": [
            "crash_record_id",
            "crash_date",
            "latitude",
            "longitude",
        ],
        "expected": {
            "crash_record_id": "crash_record_id",
            "crash_date": "crash_date",
            "latitude": "latitude",
            "longitude": "longitude",
        },
    },
    {
        "schema_id": "schema_2",
        "columns": [
            "incident_id",
            "timestamp",
            "lat",
            "lng",
        ],
        "expected": {
            "incident_id": "crash_record_id",
            "timestamp": "crash_date",
            "lat": "latitude",
            "lng": "longitude",
        },
    },
    {
        "schema_id": "schema_3",
        "columns": [
            "event_id",
            "datetime",
            "speed_limit",
            "weather",
        ],
        "expected": {
            "event_id": "crash_record_id",
            "datetime": "crash_date",
            "speed_limit": "posted_speed_limit",
            "weather": "weather_condition",
        },
    },
]


def conventional_mapping(columns):
    """Baseline: map exact canonical column names only."""
    canonical_names = set(SchemaMappingAgent.ALIASES.keys())
    return {
        column: column if column in canonical_names else None
        for column in columns
    }


def agent_mapping(columns):
    results = SchemaMappingAgent().map_columns(columns)
    return {
        item["source_column"]: item["canonical_column"]
        for item in results
    }


def score_mapping(predicted, expected):
    correct = sum(
        predicted.get(source) == target
        for source, target in expected.items()
    )
    return correct, len(expected)


def main():
    rows = []

    for schema in TEST_SCHEMAS:
        for method_name, mapper in [
            ("conventional_exact_match", conventional_mapping),
            ("alias_mapping_agent", agent_mapping),
        ]:
            start = time.perf_counter()
            predicted = mapper(schema["columns"])
            elapsed_ms = (time.perf_counter() - start) * 1000

            correct, total = score_mapping(
                predicted,
                schema["expected"],
            )

            rows.append({
                "schema_id": schema["schema_id"],
                "method": method_name,
                "correct_mappings": correct,
                "expected_mappings": total,
                "mapping_accuracy": correct / total,
                "execution_time_ms": round(elapsed_ms, 4),
                "predicted_mapping": json.dumps(predicted),
            })

    report = pd.DataFrame(rows)
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    report.to_csv(OUTPUT_FILE, index=False)

    print("\n========== MAPPING METHOD COMPARISON ==========")
    print(
        report[
            [
                "schema_id",
                "method",
                "correct_mappings",
                "expected_mappings",
                "mapping_accuracy",
                "execution_time_ms",
            ]
        ].to_string(index=False)
    )

    print("\nResults saved to:", OUTPUT_FILE)
    print(
        "\nNOTE: This is a small synthetic benchmark. "
        "It is a pilot evaluation, not evidence of general superiority."
    )


if __name__ == "__main__":
    main()
