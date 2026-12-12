import pytest
from backend.app.services.live_feed_service import LiveFeedService


def test_live_feed_service_structure():
    service = LiveFeedService.get_instance()
    # Fetch small sample of records (limit=10)
    response = service.fetch_live_feed(limit=10)

    # Response must follow strict schema
    assert response.status in ["available", "unavailable", "delayed"]
    assert response.source_url == "https://data.cityofchicago.org/resource/85ca-t3if.json"

    if response.status == "available":
        assert response.record_count > 0
        assert response.latest_source_event is not None
        assert response.fetched_at_utc is not None
        assert response.error_message is None
    elif response.status == "unavailable":
        assert response.error_message is not None


def test_live_feed_service_caching():
    service = LiveFeedService.get_instance()
    resp1 = service.fetch_live_feed(limit=10)
    resp2 = service.fetch_live_feed(limit=10, force_refresh=False)

    # Both calls within 60s should return identical cached payload
    assert resp1.fetched_at_utc == resp2.fetched_at_utc
