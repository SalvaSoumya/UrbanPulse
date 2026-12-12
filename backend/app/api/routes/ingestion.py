from fastapi import APIRouter, Query
from backend.app.schemas.analytics_schema import LiveFeedResponse
from backend.app.services.live_feed_service import live_feed_service

router = APIRouter(prefix="/ingestion", tags=["Ingestion"])


@router.get("/live-feed", response_model=LiveFeedResponse)
def get_live_crash_feed(
    limit: int = Query(5000, ge=10, le=10000, description="Maximum newest records to retrieve"),
    force_refresh: bool = Query(False, description="Bypass 60s cache and query Socrata directly"),
):
    """
    Retrieve newest records from the City of Chicago public Socrata API.
    Cached for 60 seconds to protect against rate-limiting and overload.
    Never fabricates events when the municipal API is unreachable.
    """
    return live_feed_service.fetch_live_feed(limit=limit, force_refresh=force_refresh)
