
from pathlib import Path

import pandas as pd

from urbanpulse.agents.schema_mapping_agent import SchemaMappingAgent
from urbanpulse.monitoring.provenance import (
    create_manifest,
    save_manifest,
)


PROJECT_ROOT = Path(__file__).resolve().parents[2]

SOURCE_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "chicago_crashes"
    / "chicago_crashes_sample.csv"
)

OUTPUT_FILE = (
    PROJECT_ROOT
    / "data"
    / "interim"
    / "chicago_crashes_mapped.csv"
)

MANIFEST_FILE = (
    PROJECT_ROOT
    / "data"
    / "manifests"
    / "chicago_crashes_manifest.json"
)

SOURCE_URL = "https://data.cityofchicago.org/resource/85ca-t3if.json"


def main():
    source_df = pd.read_csv(SOURCE_FILE)

    mapping = SchemaMappingAgent().map_columns(
        list(source_df.columns)
    )

    rename_map = {
        item["source_column"]: item["canonical_column"]
        for item in mapping
        if item["status"] == "mapped"
    }

    mapped_df = source_df.rename(columns=rename_map)

    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    mapped_df.to_csv(OUTPUT_FILE, index=False)

    manifest = create_manifest(
        source_file=SOURCE_FILE,
        output_file=OUTPUT_FILE,
        dataset_name="Chicago Traffic Crashes",
        source_url=SOURCE_URL,
        row_count=len(mapped_df),
        column_mappings=mapping,
    )

    save_manifest(manifest, MANIFEST_FILE)

    print("PROVENANCE MANIFEST CREATED")
    print("Rows:", manifest["row_count"])
    print("Source SHA-256:", manifest["source_sha256"])
    print("Mapped columns:", sum(x["status"] == "mapped" for x in mapping))
    print("Unmapped columns:", sum(x["status"] == "unmapped" for x in mapping))
    print("Manifest:", MANIFEST_FILE)


if __name__ == "__main__":
    main()
