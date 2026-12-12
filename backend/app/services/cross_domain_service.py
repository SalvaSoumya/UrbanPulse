import threading
from typing import Dict, List, Optional
import numpy as np
import pandas as pd

from backend.app.core.config import settings
from backend.app.schemas.cross_domain_schema import (
    ColumnCompletenessItem,
    ColumnCompletenessResponse,
    CrossDomainResponse,
    DataPoint,
    TrendlinePoint,
    VariableMetadata,
    VariableStats,
)


class CrossDomainService:
    """
    Computes genuine multi-domain associations, linear regression trendlines,
    and missingness indicators across crash, weather, PM2.5, and OSM roadway attributes.
    """

    _instance = None
    _lock = threading.Lock()

    SUPPORTED_VARIABLES: Dict[str, Dict[str, str]] = {
        "posted_speed_limit": {
            "label": "Posted Speed Limit",
            "domain": "Traffic Circumstances",
            "unit": "mph",
            "description": "Posted legal speed limit on the roadway segment",
        },
        "injuries_total": {
            "label": "Total Reported Injuries",
            "domain": "Crash Consequences",
            "unit": "injuries",
            "description": "Total count of injuries documented by police crash report",
        },
        "precipitation_mm": {
            "label": "Daily Precipitation",
            "domain": "NOAA Weather",
            "unit": "mm",
            "description": "Daily liquid precipitation recorded at Midway Airport station",
        },
        "temperature_max_c": {
            "label": "Daily Maximum Temperature",
            "domain": "NOAA Weather",
            "unit": "°C",
            "description": "Maximum daily ambient temperature recorded at Midway Airport",
        },
        "temperature_min_c": {
            "label": "Daily Minimum Temperature",
            "domain": "NOAA Weather",
            "unit": "°C",
            "description": "Minimum daily ambient temperature recorded at Midway Airport",
        },
        "average_wind_speed_m_s": {
            "label": "Average Wind Speed",
            "domain": "NOAA Weather",
            "unit": "m/s",
            "description": "Daily average wind speed recorded at Midway Airport station",
        },
        "pm25_ug_m3": {
            "label": "PM2.5 Air Quality",
            "domain": "OpenAQ Air Quality",
            "unit": "µg/m³",
            "description": "Daily fine particulate matter 2.5 concentration",
        },
        "osm_nearest_road_distance_m": {
            "label": "Nearest Road Distance",
            "domain": "Roadway Network",
            "unit": "meters",
            "description": "Euclidean distance from geocoded crash to nearest OSM roadway",
        },
        "osm_road_length_m": {
            "label": "Road Segment Length",
            "domain": "Roadway Network",
            "unit": "meters",
            "description": "Total length of the nearest OpenStreetMap road segment",
        },
    }

    def __init__(self):
        self._df: Optional[pd.DataFrame] = None
        self._load_lock = threading.Lock()

    @classmethod
    def get_instance(cls) -> "CrossDomainService":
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

            path = settings.OSM_FEATURES_CRASHES_PATH
            if not path.exists():
                raise FileNotFoundError(f"Enriched cross-domain dataset not found at {path}")

            df = pd.read_csv(path, low_memory=False)
            self._df = df
            return self._df

    def get_available_variables(self) -> List[VariableMetadata]:
        return [
            VariableMetadata(
                id=var_id,
                label=meta["label"],
                domain=meta["domain"],
                unit=meta["unit"],
                description=meta["description"],
            )
            for var_id, meta in self.SUPPORTED_VARIABLES.items()
        ]

    def analyze_cross_domain(
        self,
        var_x: str,
        var_y: str,
        limit: int = 3000,
    ) -> CrossDomainResponse:
        df = self._load_data()

        if var_x not in self.SUPPORTED_VARIABLES:
            raise ValueError(f"Unsupported variable for X axis: '{var_x}'")
        if var_y not in self.SUPPORTED_VARIABLES:
            raise ValueError(f"Unsupported variable for Y axis: '{var_y}'")
        if var_x == var_y:
            raise ValueError("Select two distinct variables for cross-domain analysis.")

        total_rows = len(df)

        # Extract numeric series, replacing infs with NaN
        sub = df[[var_x, var_y]].replace([np.inf, -np.inf], np.nan).dropna()
        valid_n = len(sub)

        if valid_n < 10:
            raise ValueError(
                f"Insufficient matching records between '{var_x}' and '{var_y}' (only {valid_n} valid pairs found)."
            )

        x_vals = sub[var_x].to_numpy(dtype=float)
        y_vals = sub[var_y].to_numpy(dtype=float)

        # Pearson correlation
        corr = float(sub[var_x].corr(sub[var_y]))
        if np.isnan(corr):
            corr = 0.0

        r_squared = round(float(corr ** 2), 4)

        # Linear regression using numpy polyfit (degree 1)
        if np.ptp(x_vals) > 0:
            slope, intercept = np.polyfit(x_vals, y_vals, 1)
            slope = float(slope)
            intercept = float(intercept)
        else:
            slope = 0.0
            intercept = float(y_vals.mean())

        # Generate trendline endpoints spanning min_x to max_x
        min_x = float(x_vals.min())
        max_x = float(x_vals.max())
        trendline_points = [
            TrendlinePoint(x=min_x, y=round(slope * min_x + intercept, 4)),
            TrendlinePoint(x=max_x, y=round(slope * max_x + intercept, 4)),
        ]

        # Sample scatter points for efficient browser rendering
        limit = max(50, min(5000, limit))
        if len(sub) > limit:
            sample_sub = sub.sample(limit, random_state=42)
        else:
            sample_sub = sub

        sample_points = [
            DataPoint(x=round(float(r[var_x]), 4), y=round(float(r[var_y]), 4))
            for _, r in sample_sub.iterrows()
        ]

        # Variable stats
        def compute_stats(col_name: str, vals: np.ndarray) -> VariableStats:
            meta = self.SUPPORTED_VARIABLES[col_name]
            orig_col = pd.to_numeric(df[col_name], errors="coerce")
            missing_cnt = int(orig_col.isna().sum())
            return VariableStats(
                name=col_name,
                label=meta["label"],
                unit=meta["unit"],
                mean=round(float(vals.mean()), 3),
                std=round(float(vals.std()), 3),
                min=round(float(vals.min()), 3),
                max=round(float(vals.max()), 3),
                valid_n=len(vals),
                missing_n=missing_cnt,
                missing_pct=round(missing_cnt / total_rows * 100, 2),
            )

        stats_x = compute_stats(var_x, x_vals)
        stats_y = compute_stats(var_y, y_vals)
        missing_rate = round((total_rows - valid_n) / total_rows * 100, 2)

        caveats = [
            "Pearson correlation (r) measures statistical linear association only; it is not proof of cause and effect.",
            "Weather and PM2.5 readings are daily station aggregates from Midway Airport and do not represent micro-climate conditions at individual crash sites.",
            "No synthetic data imputation was performed; missing observation dates remain excluded from the correlation sample.",
        ]

        return CrossDomainResponse(
            var_x=var_x,
            var_y=var_y,
            dataset_name="Chicago Crashes with Weather, PM2.5 & OSM Attributes",
            valid_sample_n=valid_n,
            total_dataset_n=total_rows,
            missing_rate_pct=missing_rate,
            pearson_r=round(corr, 4),
            r_squared=r_squared,
            linear_slope=round(slope, 6),
            linear_intercept=round(intercept, 6),
            trendline_points=trendline_points,
            sample_points=sample_points,
            stats_x=stats_x,
            stats_y=stats_y,
            caveats=caveats,
        )

    def get_column_completeness(self) -> ColumnCompletenessResponse:
        df = self._load_data()
        total_rows = len(df)
        items: List[ColumnCompletenessItem] = []

        domain_keywords = {
            "Weather": ["precipitation", "temperature", "wind", "weather"],
            "Air Quality": ["pm25"],
            "Roadway Network": ["osm_", "trafficway", "speed_limit"],
            "Crash Details": ["crash", "injur", "lighting", "coordinates", "latitude", "longitude"],
        }

        for col in df.columns:
            missing_cnt = int(df[col].isna().sum())
            valid_cnt = total_rows - missing_cnt
            pct = round(missing_cnt / total_rows * 100, 2)

            col_lower = col.lower()
            detected_domain = "General"
            for domain, keys in domain_keywords.items():
                if any(k in col_lower for k in keys):
                    detected_domain = domain
                    break

            items.append(
                ColumnCompletenessItem(
                    column_name=col,
                    data_type=str(df[col].dtype),
                    domain=detected_domain,
                    valid_count=valid_cnt,
                    missing_count=missing_cnt,
                    missing_pct=pct,
                )
            )

        # Sort with highest missingness first
        items.sort(key=lambda x: x.missing_pct, reverse=True)

        return ColumnCompletenessResponse(
            total_rows=total_rows,
            total_columns=len(df.columns),
            columns=items,
        )


cross_domain_service = CrossDomainService.get_instance()
