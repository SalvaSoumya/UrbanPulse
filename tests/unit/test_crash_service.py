import pytest
from backend.app.services.crash_service import CrashAnalyticsService


def test_crash_service_overview_metrics():
    service = CrashAnalyticsService.get_instance()
    metrics = service.get_overview_metrics()

    # Total records must match known extract size (50,000)
    assert metrics.total_records == 50000
    assert metrics.eligible_records == 49889
    assert metrics.missing_injury_records == 111

    # Verified injury prevalence: 9014 / 49889 = 18.07%
    assert metrics.injury_records_count == 9014
    assert metrics.injury_prevalence_pct == 18.07
    assert metrics.fatal_injury_count == 39

    # Valid coordinates
    assert metrics.mappable_records_count == 49387
    assert metrics.mappable_pct == 98.77
    assert metrics.missing_coordinates_count == 613

    # Date ranges
    assert metrics.date_min == "2026-05-05"
    assert metrics.date_max == "2026-10-09"

    # Aggregations exist
    assert len(metrics.time_series_daily) == 158
    assert len(metrics.time_series_weekly) >= 20
    assert len(metrics.time_series_monthly) >= 5
    assert len(metrics.top_crash_types) > 0

    # Coverage indicators exist
    assert len(metrics.coverage_indicators) == 4
    weather_cov = next(c for c in metrics.coverage_indicators if "Weather" in c.name)
    assert weather_cov.coverage_pct == 97.20

    # Tracked artifacts
    assert metrics.available_artifacts_count == 12
    assert metrics.total_tracked_artifacts == 12

    # Caveats must be explicitly present
    assert len(metrics.caveats) >= 3


def test_crash_service_artifacts_health():
    service = CrashAnalyticsService.get_instance()
    health = service.get_artifacts_health()

    assert health.total_tracked == 12
    assert health.available_count == 12
    assert health.missing_count == 0

    artifact_names = [a.name for a in health.artifacts]
    assert "Crash records" in artifact_names
    assert "Model comparison" in artifact_names
    assert "Crash manifest" in artifact_names
