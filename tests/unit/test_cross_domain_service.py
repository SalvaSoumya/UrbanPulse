import pytest
from backend.app.services.cross_domain_service import CrossDomainService


def test_cross_domain_available_variables():
    service = CrossDomainService.get_instance()
    variables = service.get_available_variables()

    assert len(variables) == 9
    var_ids = [v.id for v in variables]
    assert "posted_speed_limit" in var_ids
    assert "precipitation_mm" in var_ids
    assert "pm25_ug_m3" in var_ids
    assert "osm_nearest_road_distance_m" in var_ids

    # Check structure
    v0 = variables[0]
    assert v0.label != ""
    assert v0.domain != ""
    assert v0.unit != ""


def test_cross_domain_analysis_valid_pair():
    service = CrossDomainService.get_instance()
    res = service.analyze_cross_domain(
        var_x="posted_speed_limit",
        var_y="precipitation_mm",
        limit=500,
    )

    assert res.var_x == "posted_speed_limit"
    assert res.var_y == "precipitation_mm"
    assert res.valid_sample_n > 0
    assert res.total_dataset_n >= res.valid_sample_n
    assert -1.0 <= res.pearson_r <= 1.0
    assert 0.0 <= res.r_squared <= 1.0
    assert len(res.trendline_points) == 2
    assert len(res.sample_points) <= 500
    assert res.stats_x.name == "posted_speed_limit"
    assert res.stats_y.name == "precipitation_mm"

    # Integrity check: research caveats must be included
    assert len(res.caveats) >= 3
    assert any("correlation" in c.lower() for c in res.caveats)
    assert any("cause and effect" in c.lower() for c in res.caveats)


def test_cross_domain_analysis_same_variable_error():
    service = CrossDomainService.get_instance()
    with pytest.raises(ValueError, match="two distinct variables"):
        service.analyze_cross_domain("posted_speed_limit", "posted_speed_limit")


def test_cross_domain_analysis_invalid_variable_error():
    service = CrossDomainService.get_instance()
    with pytest.raises(ValueError, match="Unsupported variable"):
        service.analyze_cross_domain("non_existent_var", "precipitation_mm")


def test_column_completeness():
    service = CrossDomainService.get_instance()
    completeness = service.get_column_completeness()

    assert completeness.total_rows == 49385
    assert completeness.total_columns == 33
    assert len(completeness.columns) == 33

    # Check top missing column exists and has pct >= 0
    top_col = completeness.columns[0]
    assert top_col.column_name != ""
    assert 0.0 <= top_col.missing_pct <= 100.0
    assert top_col.valid_count + top_col.missing_count == completeness.total_rows
