
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import json

import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[3]


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()

    with path.open("rb") as file:
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(chunk)

    return digest.hexdigest()


def create_manifest(
    source_file: Path,
    output_file: Path,
    dataset_name: str,
    source_url: str,
    row_count: int,
    column_mappings: list[dict],
) -> dict:
    """Record dataset lineage and schema-mapping decisions."""

    source_file = source_file.resolve()
    output_file = output_file.resolve()

    manifest = {
        "dataset_name": dataset_name,
        "source_url": source_url,
        "source_file": str(source_file),
        "output_file": str(output_file),
        "created_at_utc": datetime.now(timezone.utc).isoformat(),
        "source_sha256": sha256_file(source_file),
        "row_count": row_count,
        "source_columns": [
            {
                "source_column": item["source_column"],
                "canonical_column": item["canonical_column"],
                "status": item["status"],
                "reason": item["reason"],
            }
            for item in column_mappings
        ],
    }

    return manifest


def save_manifest(manifest: dict, output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(manifest, indent=2),
        encoding="utf-8",
    )
