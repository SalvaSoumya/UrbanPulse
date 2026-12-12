from dataclasses import asdict
from fastapi import APIRouter, HTTPException
from backend.app.schemas.data_source_status_schema import (
    ConnectionCheckResult,
    IntegrationStatusResponse,
    SourceRefreshResult,
    SourcesOverviewResponse,
)
from backend.app.schemas.integration_schema import DataSourcesListResponse
from backend.app.services.data_sources_service import data_sources_service
from urbanpulse.agents.collection_agent import CollectionAgent

router = APIRouter(prefix="/data-sources", tags=["Data Sources"])
collector = CollectionAgent()


@router.get("/", response_model=DataSourcesListResponse)
def get_data_sources():
    """
    Return discovered local urban datasets with verified row counts,
    column metadata, date ranges, and SHA-256 fingerprints.
    """
    sources_meta = collector.discover_all_sources()
    sources_dicts = [asdict(s) for s in sources_meta]
    for d in sources_dicts:
        d["sha256_hash"] = d.get("sha256")
    available_cnt = sum(1 for s in sources_meta if s.status == "available")

    return {
        "total_sources": len(sources_meta),
        "available_sources": available_cnt,
        "sources": sources_dicts,
    }


@router.get("/monitoring", response_model=SourcesOverviewResponse)
def get_sources_monitoring():
    """
    Return comprehensive monitoring status for Chicago traffic, NOAA weather,
    OpenAQ PM2.5, and OSM road datasets, clearly separating live feeds from local snapshots.
    """
    return data_sources_service.get_sources_overview()


@router.get("/integration-status", response_model=IntegrationStatusResponse)
def get_integration_status():
    """
    Verify multi-domain data integration artifacts (weather join, PM2.5 join, OSM projection).
    Returns real row counts, match rates, and file integrity flags.
    """
    return data_sources_service.get_integration_status()


KNOWN_SOURCES = {"chicago_crashes", "noaa_weather", "openaq_pm25", "osm_roads"}


@router.post("/check-connection/{source_id}", response_model=ConnectionCheckResult)
@router.get("/check-connection/{source_id}", response_model=ConnectionCheckResult)
def check_connection(source_id: str):
    """
    Perform genuine connection/accessibility checks:
    - For live Chicago Socrata: performs real, bounded HTTP connection probe against endpoint.
    - For local snapshots (NOAA, OpenAQ, OSM): verifies physical file presence, row counts, and readability.
    """
    if source_id not in KNOWN_SOURCES:
        raise HTTPException(status_code=404, detail=f"Data source '{source_id}' not found.")
    return data_sources_service.check_connection(source_id)


@router.post("/refresh/{source_id}", response_model=SourceRefreshResult)
def refresh_source(source_id: str):
    """
    Trigger live refresh for supported external data feeds (Chicago Socrata),
    or safely explain snapshot status for non-live sources without destroying data.
    """
    if source_id not in KNOWN_SOURCES:
        raise HTTPException(status_code=404, detail=f"Data source '{source_id}' not found.")
    return data_sources_service.refresh_source(source_id)



