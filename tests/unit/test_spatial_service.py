import pytest
from backend.app.services.spatial_service import SpatialService


def test_spatial_query_defaults():
    service = SpatialService.get_instance()
    res = service.query_crashes(limit=500)

    # 49,385 spatial ready records in baseline
    assert res.total_matching == 49385
    assert res.returned_count == 500
    assert res.is_sampled is True
    assert 0 < res.sampling_ratio < 1.0
    assert len(res.points) == 500

    # Validate point schema
    p0 = res.points[0]
    assert 41.60 <= p0.lat <= 42.10
    assert -88.00 <= p0.lon <= -87.40
    assert p0.first_crash_type != ""
    assert isinstance(p0.injury_occurred, bool)

    # Caveats must be present
    assert len(res.caveats) >= 2


def test_spatial_query_filter_crash_type():
    service = SpatialService.get_instance()
    res = service.query_crashes(crash_type="REAR END", limit=100)

    assert res.total_matching > 0
    # Every returned point must match the filter
    for pt in res.points:
        assert pt.first_crash_type == "REAR END"


def test_spatial_query_injury_only():
    service = SpatialService.get_instance()
    res = service.query_crashes(injury_only=True, limit=100)

    assert res.total_matching > 0
    for pt in res.points:
        assert pt.injury_occurred is True
        assert pt.injuries_total > 0


def test_spatial_density_grid():
    service = SpatialService.get_instance()
    grid = service.get_density_grid(grid_resolution_deg=0.01)

    assert grid.grid_resolution_deg == 0.01
    assert grid.total_cells > 0
    assert grid.max_count_in_cell > 0
    assert len(grid.cells) == grid.total_cells

    c0 = grid.cells[0]
    assert c0.crash_count >= 2
    assert 0.0 <= c0.injury_rate_pct <= 100.0


def test_spatial_crash_types_list():
    service = SpatialService.get_instance()
    types = service.get_crash_types()

    assert len(types) >= 10
    categories = [t.category for t in types]
    assert "PARKED MOTOR VEHICLE" in categories
    assert "REAR END" in categories
