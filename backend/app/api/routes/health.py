from datetime import datetime, timezone
import sys
from fastapi import APIRouter
from backend.app.core.config import settings
from backend.app.schemas.analytics_schema import ArtifactsHealthResponse
from backend.app.schemas.provenance_schema import ProvenanceOverviewResponse
from backend.app.services.crash_service import crash_service
from backend.app.services.provenance_service import provenance_service

router = APIRouter(prefix="/health", tags=["Health & Provenance"])


@router.get("/artifacts", response_model=ArtifactsHealthResponse)
def get_artifacts_status():
    """Scan and verify all 12 tracked research and data artifacts."""
    return crash_service.get_artifacts_health()


@router.get("/system")
def get_system_health():
    """Return backend operational status, runtime info, and data readiness."""
    artifacts = crash_service.get_artifacts_health()
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "python_version": sys.version.split()[0],
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "datasets_ready": artifacts.available_count == artifacts.total_tracked,
        "artifacts_available": artifacts.available_count,
        "artifacts_tracked": artifacts.total_tracked,
    }


@router.get("/provenance-overview", response_model=ProvenanceOverviewResponse)
def get_provenance_overview(force_refresh: bool = False):
    """
    Return comprehensive dataset inventory with SHA-256 fingerprints,
    source-to-output pipeline lineage, join execution manifests, and service health status.
    """
    return provenance_service.get_provenance_overview(force_refresh=force_refresh)

