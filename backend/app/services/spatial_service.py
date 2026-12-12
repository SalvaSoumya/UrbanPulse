import threading
from typing import Dict, List, Optional
import numpy as np
import pandas as pd

from backend.app.core.config import settings
from backend.app.schemas.analytics_schema import CategoryCountItem
from backend.app.schemas.spatial_schema import (
    GridCellItem,
    SpatialBounds,
    SpatialDensityResponse,
    SpatialPointItem,
    SpatialQueryResponse,
)


class SpatialService:
    """
    Manages spatial bounding-box queries, sampling, and density grid binning
    over the 49,385 spatial-ready Chicago crash records.
    """

    _instance = None
    _lock = threading.Lock()

    def __init__(self):
        self._df: Optional[pd.DataFrame] = None
        self._load_lock = threading.Lock()

    @classmethod
    def get_instance(cls) -> "SpatialService":
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = cls()
        return cls._instance

    def _load_data(self) -> pd.DataFrame:
        if self._df is not None:
            return self._df

        with self._load_lock:
            if self._df is not None:
                return self._df

            path = settings.SPATIAL_CRASHES_PATH
            if not path.exists():
                raise FileNotFoundError(f"Spatial dataset not found at {path}")

            df = pd.read_csv(path, low_memory=False)
            df["latitude"] = pd.to_numeric(df["latitude"], errors="coerce")
            df["longitude"] = pd.to_numeric(df["longitude"], errors="coerce")
            df["injuries_total"] = pd.to_numeric(df["injuries_total"], errors="coerce")
            df["posted_speed_limit"] = pd.to_numeric(df["posted_speed_limit"], errors="coerce")
            
            # Filter rows with non-null coords
            df = df.dropna(subset=["latitude", "longitude"]).copy()
            self._df = df
            return self._df

    def get_crash_types(self) -> List[CategoryCountItem]:
        df = self._load_data()
        counts = df["first_crash_type"].dropna().value_counts()
        total = len(df)
        return [
            CategoryCountItem(
                category=str(cat),
                count=int(cnt),
                percentage=round(cnt / total * 100, 2),
            )
            for cat, cnt in counts.items()
        ]

    def query_crashes(
        self,
        min_lat: float = 41.60,
        max_lat: float = 42.10,
        min_lon: float = -88.00,
        max_lon: float = -87.40,
        crash_type: Optional[str] = None,
        injury_only: bool = False,
        limit: int = 1500,
    ) -> SpatialQueryResponse:
        df = self._load_data()

        # Validate bounding coordinates
        if min_lat > max_lat:
            min_lat, max_lat = max_lat, min_lat
        if min_lon > max_lon:
            min_lon, max_lon = max_lon, min_lon

        # Spatial bounding mask
        mask = (
            df["latitude"].between(min_lat, max_lat)
            & df["longitude"].between(min_lon, max_lon)
        )

        if crash_type and crash_type != "ALL":
            mask &= (df["first_crash_type"].str.upper() == crash_type.strip().upper())

        if injury_only:
            mask &= (df["injuries_total"].fillna(0) > 0)

        matching = df[mask]
        total_matching = len(matching)

        # Enforce sampling limit (max 5000 to keep client responsive)
        limit = max(10, min(5000, limit))
        is_sampled = total_matching > limit

        if is_sampled:
            sample_df = matching.sample(limit, random_state=42)
            sampling_ratio = round(limit / total_matching, 4)
        else:
            sample_df = matching
            sampling_ratio = 1.0

        # Build point items
        points: List[SpatialPointItem] = []
        for _, row in sample_df.iterrows():
            date_val = str(row.get("crash_date", ""))[:16].replace("T", " ")
            has_inj = pd.notna(row.get("injuries_total"))
            inj_count = int(row["injuries_total"]) if has_inj else None
            speed = int(row["posted_speed_limit"]) if pd.notna(row.get("posted_speed_limit")) else None
            points.append(
                SpatialPointItem(
                    id=str(row.get("crash_record_id", "")),
                    lat=round(float(row["latitude"]), 6),
                    lon=round(float(row["longitude"]), 6),
                    date=date_val,
                    crash_date=date_val,
                    first_crash_type=str(row.get("first_crash_type", "UNKNOWN")),
                    injuries_total=inj_count,
                    posted_speed_limit=speed,
                    weather_condition=str(row.get("weather_condition", "UNKNOWN")) if pd.notna(row.get("weather_condition")) else None,
                    lighting_condition=str(row.get("lighting_condition", "UNKNOWN")) if pd.notna(row.get("lighting_condition")) else None,
                    injury_occurred=(inj_count is not None and inj_count > 0),
                )
            )


        # Top crash types in matching subset
        type_counts = matching["first_crash_type"].dropna().value_counts().head(8)
        top_types: List[CategoryCountItem] = [
            CategoryCountItem(
                category=str(cat),
                count=int(cnt),
                percentage=round(cnt / total_matching * 100, 2) if total_matching else 0.0,
            )
            for cat, cnt in type_counts.items()
        ]

        caveats = [
            "Map markers represent historical recorded crashes from municipal police reports.",
            "Display points are sampled when matching records exceed the view threshold to ensure responsive browser rendering.",
            "Historical crash density does not constitute an operational emergency dispatch ranking or future-risk forecast.",
        ]

        return SpatialQueryResponse(
            total_matching=total_matching,
            returned_count=len(points),
            limit=limit,
            is_sampled=is_sampled,
            sampling_ratio=sampling_ratio,
            bounds=SpatialBounds(
                min_lat=min_lat,
                max_lat=max_lat,
                min_lon=min_lon,
                max_lon=max_lon,
            ),
            points=points,
            top_crash_types=top_types,
            caveats=caveats,
        )

    def get_density_grid(self, grid_resolution_deg: float = 0.01) -> SpatialDensityResponse:
        """
        Aggregate coordinates into discrete geographic bins (~0.01 deg ~= 1.1 km).
        Provides a comprehensive overview of all 49,385 records without client lag.
        """
        df = self._load_data()
        res = max(0.005, min(0.05, grid_resolution_deg))

        binned = df.copy()
        binned["lat_bin"] = (np.round(binned["latitude"] / res) * res).round(4)
        binned["lon_bin"] = (np.round(binned["longitude"] / res) * res).round(4)

        grouped = binned.groupby(["lat_bin", "lon_bin"]).agg(
            crash_count=("crash_record_id", "count"),
            injury_count=("injuries_total", lambda x: int((x > 0).sum())),
        ).reset_index()

        grouped["injury_rate_pct"] = (
            grouped["injury_count"] / grouped["crash_count"] * 100
        ).round(2)

        # Only retain cells with at least 2 crashes to eliminate single-point noise
        filtered_grid = grouped[grouped["crash_count"] >= 2].sort_values("crash_count", ascending=False)
        max_in_cell = int(filtered_grid["crash_count"].max()) if not filtered_grid.empty else 0

        cells = [
            GridCellItem(
                lat_bin=float(row["lat_bin"]),
                lon_bin=float(row["lon_bin"]),
                crash_count=int(row["crash_count"]),
                injury_count=int(row["injury_count"]),
                injury_rate_pct=float(row["injury_rate_pct"]),
            )
            for _, row in filtered_grid.iterrows()
        ]

        caveats = [
            f"Spatial density is discretized at {res}° resolution across recorded Chicago crashes.",
            "Grid counts aggregate historical events and do not account for exposure (traffic volume).",
        ]

        return SpatialDensityResponse(
            grid_resolution_deg=res,
            total_cells=len(cells),
            max_count_in_cell=max_in_cell,
            cells=cells,
            caveats=caveats,
        )


spatial_service = SpatialService.get_instance()
