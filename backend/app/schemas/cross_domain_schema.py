from typing import List, Optional
from pydantic import BaseModel, Field


class DataPoint(BaseModel):
    x: float
    y: float


class TrendlinePoint(BaseModel):
    x: float
    y: float


class VariableStats(BaseModel):
    name: str
    label: str
    unit: str
    mean: float
    std: float
    min: float
    max: float
    valid_n: int
    missing_n: int
    missing_pct: float


class VariableMetadata(BaseModel):
    id: str
    label: str
    domain: str  # "Traffic Circumstances", "Environmental", "Roadway Network"
    unit: str
    description: str


class CrossDomainResponse(BaseModel):
    var_x: str
    var_y: str
    dataset_name: str
    valid_sample_n: int
    total_dataset_n: int
    missing_rate_pct: float
    pearson_r: float
    r_squared: float
    linear_slope: float
    linear_intercept: float
    trendline_points: List[TrendlinePoint]
    sample_points: List[DataPoint]
    stats_x: VariableStats
    stats_y: VariableStats
    caveats: List[str]


class ColumnCompletenessItem(BaseModel):
    column_name: str
    data_type: str
    domain: str
    valid_count: int
    missing_count: int
    missing_pct: float


class ColumnCompletenessResponse(BaseModel):
    total_rows: int
    total_columns: int
    columns: List[ColumnCompletenessItem]
