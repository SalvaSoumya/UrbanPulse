import pandas as pd
import pytest
from urbanpulse.agents.integration_agent import IntegrationAgent


def test_integration_agent_joins_without_row_multiplication():
    agent = IntegrationAgent()

    crashes_df = pd.DataFrame({
        "crash_record_id": ["CR1", "CR2", "CR3"],
        "crash_date": ["2023-01-01 10:00:00", "2023-01-01 14:00:00", "2023-01-02 08:00:00"],
        "injuries_total": [0, 1, 0],
    })

    weather_df = pd.DataFrame({
        "date": ["2023-01-01", "2023-01-02"],
        "temperature_f": [32.0, 35.0],
        "precipitation_inches": [0.0, 0.1],
    })

    joined_df, stats = agent.integrate_datasets(
        primary_df=crashes_df,
        secondary_df=weather_df,
        primary_key="crash_date",
        secondary_key="date",
        join_type="left_temporal_date",
        secondary_domain="weather",
    )

    # Primary count must be strictly preserved (no row duplication)
    assert len(joined_df) == len(crashes_df)
    assert stats.row_count_before == 3
    assert stats.row_count_after == 3
    assert stats.matched_count == 3
    assert stats.unmatched_count == 0
    assert stats.matching_rate == 100.0
    assert "temperature_f" in joined_df.columns


def test_integration_agent_prevents_accidental_many_to_many_multiplication():
    agent = IntegrationAgent()

    crashes_df = pd.DataFrame({
        "crash_record_id": ["CR1", "CR2"],
        "crash_date": ["2023-01-01 10:00:00", "2023-01-01 14:00:00"],
    })

    # Weather table with duplicates on the join key (which would double the row count)
    duplicate_weather_df = pd.DataFrame({
        "date": ["2023-01-01", "2023-01-01"],  # Duplicate date!
        "temperature_f": [32.0, 33.0],
    })

    joined_df, stats = agent.integrate_datasets(
        primary_df=crashes_df,
        secondary_df=duplicate_weather_df,
        primary_key="crash_date",
        secondary_key="date",
        join_type="left_temporal_date",
        secondary_domain="weather",
    )

    # The agent deduplicates the right table before join, preserving length
    assert len(joined_df) == len(crashes_df)
    assert stats.row_count_after == len(crashes_df)


def test_integration_agent_records_limitations():
    agent = IntegrationAgent()

    crashes_df = pd.DataFrame({
        "crash_record_id": ["CR1"],
        "crash_date": ["2023-01-01 10:00:00"],
    })

    pm25_df = pd.DataFrame({
        "date": ["2023-01-01"],
        "pm25": [12.4],
    })

    joined_df, stats = agent.integrate_datasets(
        primary_df=crashes_df,
        secondary_df=pm25_df,
        primary_key="crash_date",
        secondary_key="date",
        join_type="left_temporal_date",
        secondary_domain="pm25",
    )

    assert any("monitor" in lim.lower() or "temporal" in lim.lower() for lim in stats.limitations)
