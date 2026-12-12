import os
from urbanpulse.agents.collection_agent import CollectionAgent


def test_collection_agent_discovers_sources():
    collector = CollectionAgent()
    sources = collector.discover_all_sources()

    assert len(sources) >= 4
    source_ids = [s.source_id for s in sources]
    assert "chicago_crashes" in source_ids
    assert "noaa_weather" in source_ids
    assert "openaq_pm25" in source_ids
    assert "osm_roads" in source_ids

    crashes = next(s for s in sources if s.source_id == "chicago_crashes")
    assert crashes.status == "available"
    assert crashes.row_count > 0
    assert crashes.col_count > 0
    assert crashes.sha256_hash is not None
    assert len(crashes.sha256_hash) == 64
    col_names = [c.name for c in crashes.columns]
    assert "crash_date" in col_names or "CRASH_DATE" in col_names or "crash_record_id" in col_names


def test_collection_agent_distinguishes_unavailable_sources():
    collector = CollectionAgent()
    meta = collector.discover_source("non_existent_source", "data/raw/imaginary.csv")

    assert meta.status == "unavailable"
    assert meta.row_count == 0
    assert meta.col_count == 0
    assert not meta.sha256_hash
    assert "not found" in meta.error_message.lower()
