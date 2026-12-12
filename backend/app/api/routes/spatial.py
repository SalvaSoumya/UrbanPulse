from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query

from backend.app.schemas.analytics_schema import CategoryCountItem
from backend.app.schemas.spatial_schema import SpatialDensityResponse, SpatialQueryResponse
from backend.app.services.spatial_service import spatial_service

router = APIRouter(prefix="/spatial", tags=["Spatial Analytics"])


@router.get("/crashes", response_model=SpatialQueryResponse)
def get_spatial_crashes(
    min_lat: float = Query(41.60, ge=-90, le=90, description="Minimum latitude bounding box"),
    max_lat: float = Query(42.10, ge=-90, le=90, description="Maximum latitude bounding box"),
    min_lon: float = Query(-88.00, ge=-180, le=180, description="Minimum longitude bounding box"),
    max_lon: float = Query(-87.40, ge=-180, le=180, description="Maximum longitude bounding box"),
    crash_type: Optional[str] = Query(None, description="Filter by primary collision type (or 'ALL')"),
    injury_only: bool = Query(False, description="Filter only crashes where injuries_total > 0"),
    limit: int = Query(1500, ge=10, le=5000, description="Maximum points returned to browser to prevent client lag"),
):
    """
    Query geolocated crash records within specified bounding-box coordinates.
    Applies deterministic sampling if the count of matching records exceeds limit.
    """
    try:
        return spatial_service.query_crashes(
            min_lat=min_lat,
            max_lat=max_lat,
            min_lon=min_lon,
            max_lon=max_lon,
            crash_type=crash_type,
            injury_only=injury_only,
            limit=limit,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Spatial query failed: {str(exc)}")


@router.get("/density-grid", response_model=SpatialDensityResponse)
def get_spatial_density_grid(
    grid_resolution_deg: Optional[float] = Query(None, ge=0.005, le=0.05, description="Grid resolution in degrees (~0.01° ~= 1.1km)"),
    resolution: Optional[float] = Query(None, ge=0.005, le=0.05, description="Alternative alias for grid_resolution_deg"),
):
    """
    Return binned spatial crash density and injury rates across Chicago.
    Aggregates all 49,385 spatial records into geographic cells.
    """
    try:
        res_deg = grid_resolution_deg if grid_resolution_deg is not None else (resolution if resolution is not None else 0.01)
        return spatial_service.get_density_grid(grid_resolution_deg=res_deg)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to generate density grid: {str(exc)}")


@router.get("/crash-types", response_model=List[CategoryCountItem])
def get_available_crash_types():
    """Return distinct crash types present in the spatial dataset with counts."""
    try:
        return spatial_service.get_crash_types()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
