from typing import List, Optional
from pydantic import BaseModel, Field
from backend.app.schemas.analytics_schema import CategoryCountItem


class SpatialPointItem(BaseModel):
    id: str = Field(..., description="Crash record identifier")
    lat: float = Field(..., description="Latitude (WGS84)")
    lon: float = Field(..., description="Longitude (WGS84)")
    date: str = Field(..., description="Timestamp of crash event")
    crash_date: Optional[str] = Field(None, description="Timestamp of crash event (frontend compatibility alias)")
    first_crash_type: str = Field(..., description="Primary collision type")
    injuries_total: Optional[int] = Field(None, description="Total reported injuries (None if unrecorded/missing)")
    posted_speed_limit: Optional[int] = Field(None, description="Posted speed limit in mph")
    weather_condition: Optional[str] = Field(None, description="Reported weather condition")
    lighting_condition: Optional[str] = Field(None, description="Reported lighting condition")
    injury_occurred: bool = Field(..., description="True if injuries_total > 0")



class SpatialBounds(BaseModel):
    min_lat: float
    max_lat: float
    min_lon: float
    max_lon: float


class SpatialQueryResponse(BaseModel):
    total_matching: int = Field(..., description="Total historical records matching the filter in dataset")
    returned_count: int = Field(..., description="Number of sampled points returned to the client")
    limit: int = Field(..., description="Client requested point limit")
    is_sampled: bool = Field(..., description="True if returned_count < total_matching")
    sampling_ratio: float = Field(..., description="Ratio of returned points to total matching (0.0 to 1.0)")
    bounds: SpatialBounds = Field(..., description="Spatial bounding box query limits")
    points: List[SpatialPointItem] = Field(..., description="Array of geo-located crash points")
    top_crash_types: List[CategoryCountItem] = Field(..., description="Distribution of crash types in matching subset")
    caveats: List[str] = Field(..., description="Research caveats and methodological notices")


class GridCellItem(BaseModel):
    lat_bin: float = Field(..., description="Center latitude of the grid cell")
    lon_bin: float = Field(..., description="Center longitude of the grid cell")
    crash_count: int = Field(..., description="Total recorded crashes in cell")
    injury_count: int = Field(..., description="Total crashes with injuries in cell")
    injury_rate_pct: float = Field(..., description="Percentage of crashes resulting in injury")


class SpatialDensityResponse(BaseModel):
    grid_resolution_deg: float = Field(..., description="Grid cell resolution in degrees (~0.01 deg ~= 1.1 km)")
    total_cells: int = Field(..., description="Number of populated spatial cells")
    max_count_in_cell: int = Field(..., description="Highest crash count in any single cell")
    cells: List[GridCellItem] = Field(..., description="Populated grid cell records")
    caveats: List[str]
