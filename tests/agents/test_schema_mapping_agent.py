from urbanpulse.agents.schema_mapping_agent import SchemaMappingAgent


def test_known_aliases_are_mapped():
    agent = SchemaMappingAgent()

    results = agent.map_columns([
        "incident_id",
        "timestamp",
        "lat",
        "lng",
    ])

    mappings = {
        item["source_column"]: item["canonical_column"]
        for item in results
    }

    assert mappings["incident_id"] == "crash_record_id"
    assert mappings["timestamp"] == "crash_date"
    assert mappings["lat"] == "latitude"
    assert mappings["lng"] == "longitude"


def test_unknown_column_is_not_guessed():
    agent = SchemaMappingAgent()

    result = agent.map_columns(["unknown_measurement"])[0]

    assert result["status"] == "unmapped"
    assert result["canonical_column"] is None
    assert result["confidence"] == 0.0


def test_uncertain_mapping_requires_approval():
    agent = SchemaMappingAgent()

    # "precipitation" or "temp" are candidates for weather features with partial confidence
    results = agent.map_columns(["temp", "precipitation"])
    for r in results:
        if r["status"] == "uncertain":
            assert r["requires_approval"] is True
            assert r["confidence"] < 0.90


def test_human_approval_and_rejection():
    agent = SchemaMappingAgent()

    # Approve an uncertain mapping
    approved = agent.approve_mapping("temp", "temperature_f")
    assert approved["status"] == "approved"
    assert approved["canonical_column"] == "temperature_f"
    assert approved["confidence"] == 1.0

    # Reject a mapping
    rejected = agent.reject_mapping("random_field")
    assert rejected["status"] == "rejected"
    assert rejected["canonical_column"] is None
    assert rejected["confidence"] == 0.0
