import pandas as pd
from urbanpulse.agents.validation_agent import ValidationAgent


def test_validation_detects_missing_values():
    df = pd.DataFrame({
        "crash_record_id": ["A", "B"],
        "weather_condition": ["CLEAR", None],
    })

    result = ValidationAgent().validate(
        df,
        dataset_name="test_crashes",
        required_columns=["crash_record_id", "weather_condition"],
    )

    assert result.records == 2
    assert result.missing_cells == 1
    assert result.passed is True


def test_validation_detects_missing_required_column():
    df = pd.DataFrame({"crash_record_id": ["A"]})

    result = ValidationAgent().validate(
        df,
        dataset_name="test_crashes",
        required_columns=["crash_record_id", "weather_condition"],
    )

    assert result.passed is False
    assert result.missing_required_columns == ["weather_condition"]


def test_validation_separates_zeros_from_missing():
    # Valid numeric zeros (e.g., 0 injuries) must not be counted as missing values
    df = pd.DataFrame({
        "injuries_total": [0, 0, None, 2],
        "crash_record_id": ["1", "2", "3", "4"],
    })

    result = ValidationAgent().validate(
        df,
        dataset_name="test_zero_distinction",
        required_columns=["crash_record_id"],
    )

    assert result.records == 4
    # Exactly one missing value (None), not 3!
    assert result.missing_cells == 1
    inj_detail = result.column_details.get("injuries_total")
    assert inj_detail is not None
    assert inj_detail["missing_count"] == 1
    assert inj_detail["zero_count"] == 2


def test_validation_detects_out_of_bounds_coordinates():
    # Chicago coordinates bounding box is roughly lat 41.6 to 42.1, lon -88.0 to -87.4
    df = pd.DataFrame({
        "crash_record_id": ["1", "2", "3"],
        "latitude": [41.8781, 0.0, 52.5200],  # 0.0 is null island, 52.52 is Berlin
        "longitude": [-87.6298, 0.0, 13.4050],
    })

    result = ValidationAgent().validate(
        df,
        dataset_name="test_coords",
        required_columns=["crash_record_id", "latitude", "longitude"],
    )

    assert result.coordinate_issues > 0


def test_validation_detects_duplicate_records():
    df = pd.DataFrame({
        "crash_record_id": ["ID_1", "ID_1", "ID_2"],
        "val": [10, 10, 20],
    })

    result = ValidationAgent().validate(
        df,
        dataset_name="test_dupes",
        required_columns=["crash_record_id"],
    )

    assert result.duplicate_rows == 1
