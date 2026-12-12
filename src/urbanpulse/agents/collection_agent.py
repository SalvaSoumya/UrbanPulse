from dataclasses import dataclass, asdict
from datetime import datetime, timezone
import hashlib
from pathlib import Path
from typing import Dict, List, Optional
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[3]


@dataclass
class ColumnInfo:
    name: str
    dtype: str
    sample_values: List[str]


@dataclass
class SourceMetadata:
    source_id: str
    name: str
    domain: str
    file_path: str
    status: str  # "available" | "unavailable" | "invalid"
    row_count: int
    column_count: int
    columns: List[ColumnInfo]
    date_min: Optional[str]
    date_max: Optional[str]
    file_size_kb: float
    sha256: str
    retrieved_at_utc: str
    error_message: Optional[str] = None

    @property
    def col_count(self) -> int:
        return self.column_count

    @property
    def sha256_hash(self) -> str:
        return self.sha256


class CollectionAgent:
    """
    Data Source / Collection Agent.
    Discovers, verifies, and fingerprints local urban datasets without fabrication.
    """

    SUPPORTED_SOURCES = {
        "chicago_crashes": {
            "name": "Chicago Traffic Crashes",
            "domain": "Traffic Safety & Incidents",
            "relative_path": Path("data/raw/chicago_crashes/chicago_crashes_sample.csv"),
            "date_col": "crash_date",
        },
        "noaa_weather": {
            "name": "NOAA Midway Airport Weather",
            "domain": "Meteorological Conditions",
            "relative_path": Path("data/raw/noaa_weather/chicago_midway_daily_weather.csv"),
            "date_col": "date",
        },
        "openaq_pm25": {
            "name": "OpenAQ PM2.5 Air Quality",
            "domain": "Ambient Air Quality",
            "relative_path": Path("data/raw/openaq/chicago_pm25_daily.csv"),
            "date_col": "date",
        },
        "osm_roads": {
            "name": "OpenStreetMap Roadway Network",
            "domain": "Roadway Infrastructure",
            "relative_path": Path("data/processed/chicago_crashes_with_osm_features.csv"),
            "date_col": "crash_date",
        },
    }

    def __init__(self, root_dir: Optional[Path] = None):
        self.root_dir = root_dir or PROJECT_ROOT

    def _compute_sha256(self, path: Path) -> str:
        hasher = hashlib.sha256()
        with open(path, "rb") as f:
            for chunk in iter(lambda: f.read(65536), b""):
                hasher.update(chunk)
        return hasher.hexdigest()

    def discover_source(self, source_id: str, file_path_override: Optional[str] = None) -> SourceMetadata:
        if file_path_override:
            p = Path(file_path_override)
            file_path = p if p.is_absolute() else self.root_dir / p
            if not file_path.exists():
                return SourceMetadata(
                    source_id=source_id,
                    name=source_id,
                    domain="Unknown",
                    file_path=str(file_path),
                    status="unavailable",
                    row_count=0,
                    column_count=0,
                    columns=[],
                    date_min=None,
                    date_max=None,
                    file_size_kb=0.0,
                    sha256="",
                    retrieved_at_utc=datetime.now(timezone.utc).isoformat(),
                    error_message=f"File not found on disk at {file_path}",
                )
            spec = {"name": source_id, "domain": "Custom", "relative_path": file_path, "date_col": None}
        elif source_id not in self.SUPPORTED_SOURCES:
            return SourceMetadata(
                source_id=source_id,
                name="Unknown Source",
                domain="Unknown",
                file_path="",
                status="unavailable",
                row_count=0,
                column_count=0,
                columns=[],
                date_min=None,
                date_max=None,
                file_size_kb=0.0,
                sha256="",
                retrieved_at_utc=datetime.now(timezone.utc).isoformat(),
                error_message=f"Source identifier '{source_id}' is not recognized.",
            )
        else:
            spec = self.SUPPORTED_SOURCES[source_id]
            file_path = self.root_dir / spec["relative_path"]

        if not file_path.exists():
            return SourceMetadata(
                source_id=source_id,
                name=spec["name"],
                domain=spec["domain"],
                file_path=str(file_path),
                status="unavailable",
                row_count=0,
                column_count=0,
                columns=[],
                date_min=None,
                date_max=None,
                file_size_kb=0.0,
                sha256="",
                retrieved_at_utc=datetime.now(timezone.utc).isoformat(),
                error_message=f"File not found on disk at {file_path}",
            )

        try:
            size_kb = round(file_path.stat().st_size / 1024, 2)
            sha256_hash = self._compute_sha256(file_path)

            # Inspect dataframe schema
            df = pd.read_csv(file_path, nrows=5000)
            # Full row count
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                total_lines = sum(1 for _ in f)
            total_rows = max(0, total_lines - 1)

            cols_info: List[ColumnInfo] = []
            for col in df.columns:
                samples = df[col].dropna().astype(str).head(3).tolist()
                cols_info.append(
                    ColumnInfo(
                        name=col,
                        dtype=str(df[col].dtype),
                        sample_values=samples,
                    )
                )

            # Date extraction
            date_min, date_max = None, None
            date_col = spec.get("date_col")
            if date_col and date_col in df.columns:
                date_series = pd.to_datetime(df[date_col], errors="coerce").dropna()
                if not date_series.empty:
                    date_min = date_series.min().strftime("%Y-%m-%d")
                    date_max = date_series.max().strftime("%Y-%m-%d")

            return SourceMetadata(
                source_id=source_id,
                name=spec["name"],
                domain=spec["domain"],
                file_path=str(file_path),
                status="available",
                row_count=total_rows,
                column_count=len(df.columns),
                columns=cols_info,
                date_min=date_min,
                date_max=date_max,
                file_size_kb=size_kb,
                sha256=sha256_hash,
                retrieved_at_utc=datetime.now(timezone.utc).isoformat(),
            )
        except Exception as exc:
            return SourceMetadata(
                source_id=source_id,
                name=spec["name"],
                domain=spec["domain"],
                file_path=str(file_path),
                status="invalid",
                row_count=0,
                column_count=0,
                columns=[],
                date_min=None,
                date_max=None,
                file_size_kb=0.0,
                sha256="",
                retrieved_at_utc=datetime.now(timezone.utc).isoformat(),
                error_message=f"Failed to read file: {str(exc)}",
            )

    def discover_all_sources(self) -> List[SourceMetadata]:
        return [self.discover_source(s_id) for s_id in self.SUPPORTED_SOURCES.keys()]

    def load_dataframe(self, source_id: str, limit: Optional[int] = None) -> pd.DataFrame:
        if source_id not in self.SUPPORTED_SOURCES:
            raise ValueError(f"Unknown source: '{source_id}'")

        file_path = self.root_dir / self.SUPPORTED_SOURCES[source_id]["relative_path"]
        if not file_path.exists():
            raise FileNotFoundError(f"Source file not found at {file_path}")

        if limit:
            return pd.read_csv(file_path, nrows=limit, low_memory=False)
        return pd.read_csv(file_path, low_memory=False)
