from dataclasses import dataclass, asdict
from typing import Dict, List, Optional
import numpy as np
import pandas as pd


@dataclass
class ColumnQualityDetail:
    missing_count: int
    missing_pct: float
    valid_count: int
    zero_count: int
    dtype: str

    def __getitem__(self, item: str):
        return getattr(self, item)


@dataclass
class ValidationResult:
    dataset_name: str
    records: int
    columns: int
    missing_cells: int
    duplicate_rows: int
    missing_required_columns: List[str]
    coordinate_anomalies: int
    timestamp_anomalies: int
    duplicate_keys: int
    column_details: Dict[str, ColumnQualityDetail]
    issues: List[str]
    passed: bool

    @property
    def coordinate_issues(self) -> int:
        return self.coordinate_anomalies


class ValidationAgent:
    """
    Data Quality / Validation Agent.
    Detects missing values, duplicates, invalid timestamps, out-of-range coordinates,
    and schema violations while strictly distinguishing missing cells from valid zeros.
    """

    CHICAGO_LAT_RANGE = (41.60, 42.10)
    CHICAGO_LON_RANGE = (-88.00, -87.40)

    def validate(
        self,
        df: pd.DataFrame,
        dataset_name: str,
        required_columns: Optional[List[str]] = None,
        key_column: Optional[str] = None,
        date_column: Optional[str] = None,
        lat_column: Optional[str] = "latitude",
        lon_column: Optional[str] = "longitude",
    ) -> ValidationResult:
        required_columns = required_columns or []
        issues: List[str] = []
        total_records = len(df)

        # 1. Schema check
        missing_columns = sorted(set(required_columns) - set(df.columns))
        if missing_columns:
            issues.append(f"Missing required columns: {missing_columns}")

        # 2. Missing cells and duplicates
        missing_cells = int(df.isna().sum().sum())
        duplicate_rows = int(df.duplicated().sum())

        if missing_cells > 0:
            issues.append(f"Dataset contains {missing_cells} missing cells.")
        if duplicate_rows > 0:
            issues.append(f"Dataset contains {duplicate_rows} duplicate rows.")

        # 3. Column-by-column missingness vs valid zero count
        col_details: Dict[str, ColumnQualityDetail] = {}
        for col in df.columns:
            na_cnt = int(df[col].isna().sum())
            val_cnt = total_records - na_cnt
            pct = round((na_cnt / total_records * 100), 2) if total_records > 0 else 0.0

            # Count actual numeric or boolean zeros (valid zeros)
            zero_cnt = 0
            if pd.api.types.is_numeric_dtype(df[col]):
                zero_cnt = int((df[col] == 0).sum())
            elif pd.api.types.is_bool_dtype(df[col]):
                zero_cnt = int((df[col] == False).sum())

            col_details[col] = ColumnQualityDetail(
                missing_count=na_cnt,
                missing_pct=pct,
                valid_count=val_cnt,
                zero_count=zero_cnt,
                dtype=str(df[col].dtype),
            )

        # 4. Duplicate primary keys (if specified)
        duplicate_keys = 0
        if key_column and key_column in df.columns:
            duplicate_keys = int(df[key_column].duplicated().sum())
            if duplicate_keys > 0:
                issues.append(f"Key column '{key_column}' contains {duplicate_keys} duplicate IDs.")

        # 5. Timestamp anomalies
        timestamp_anomalies = 0
        if date_column and date_column in df.columns:
            parsed_dates = pd.to_datetime(df[date_column], errors="coerce")
            timestamp_anomalies = int(parsed_dates.isna().sum()) - int(df[date_column].isna().sum())
            if timestamp_anomalies > 0:
                issues.append(f"Date column '{date_column}' contains {timestamp_anomalies} unparseable timestamps.")

        # 6. Coordinate bounds check (Chicago metro area)
        coordinate_anomalies = 0
        if lat_column and lon_column and lat_column in df.columns and lon_column in df.columns:
            valid_coords = df[[lat_column, lon_column]].dropna()
            out_of_bounds = valid_coords[
                (valid_coords[lat_column] < self.CHICAGO_LAT_RANGE[0])
                | (valid_coords[lat_column] > self.CHICAGO_LAT_RANGE[1])
                | (valid_coords[lon_column] < self.CHICAGO_LON_RANGE[0])
                | (valid_coords[lon_column] > self.CHICAGO_LON_RANGE[1])
            ]
            coordinate_anomalies = len(out_of_bounds)
            if coordinate_anomalies > 0:
                issues.append(
                    f"{coordinate_anomalies} geocoded records fall outside Cook County / Chicago bounding box."
                )

        passed = len(missing_columns) == 0

        return ValidationResult(
            dataset_name=dataset_name,
            records=total_records,
            columns=len(df.columns),
            missing_cells=missing_cells,
            duplicate_rows=duplicate_rows,
            missing_required_columns=missing_columns,
            coordinate_anomalies=coordinate_anomalies,
            timestamp_anomalies=timestamp_anomalies,
            duplicate_keys=duplicate_keys,
            column_details=col_details,
            issues=issues,
            passed=passed,
        )

    def validate_to_dict(
        self,
        df: pd.DataFrame,
        dataset_name: str,
        required_columns: Optional[List[str]] = None,
        key_column: Optional[str] = None,
        date_column: Optional[str] = None,
        lat_column: Optional[str] = "latitude",
        lon_column: Optional[str] = "longitude",
    ) -> dict:
        result = self.validate(
            df=df,
            dataset_name=dataset_name,
            required_columns=required_columns,
            key_column=key_column,
            date_column=date_column,
            lat_column=lat_column,
            lon_column=lon_column,
        )
        return asdict(result)
