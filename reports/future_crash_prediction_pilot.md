# UrbanPulse Future Crash-Occurrence Prediction Pilot

- Target: whether at least one crash is recorded in the same grid cell on the next calendar day
- Grid resolution: 0.01 degrees
- Initial study cells: 686
- Panel rows: 107,702
- Date range: 2026-05-05 to 2026-10-08
- Train / validation / test rows: 64,484 / 21,266 / 21,952
- Features: grid_lat, grid_lon, crashes_previous_day, crashes_previous_7_days, weekday, month, day_of_month, pm25_ug_m3, pm25_matched

## Test results

              model  threshold_selected_on_validation  validation_f1  test_records  test_positive_rate  test_accuracy  test_precision  test_recall  test_f1  test_roc_auc  test_average_precision
      Random Forest                              0.38       0.574195         21952            0.312272       0.615935        0.436849     0.795186 0.563906      0.722792                0.518183
Logistic Regression                              0.38       0.558036         21952            0.312272       0.636297        0.448006     0.709555 0.549232      0.708425                0.515021

## Limitations
- Short observation window; performance may not generalize to other seasons or years.
- Grid cells are included only if observed in the initial 60% period.
- A zero means no crash was recorded in that cell/day, not verified absence of crashes.
- Crash reports may be delayed or incomplete.
- This is a retrospective pilot, not an operationally validated early-warning system.
- Performance should be compared against simple prevalence and persistence baselines before any deployment claim.
