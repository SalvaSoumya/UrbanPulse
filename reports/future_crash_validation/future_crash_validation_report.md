# UrbanPulse Future-Crash Validation Summary

- Input file: `data\processed\chicago_crashes_spatial_ready.csv`
- Rows used: 49,385 across 158 dates.
- Date range: 2026-05-05 00:00:00 to 2026-10-09 00:00:00.
- Input has exactly 50,000 rows: **False** (possible cap; confirm download coverage).
- Zero-crash grid-days: 72,788 (68.0%).
- Best model F1: 0.5630; best simple-baseline F1: 0.4422.
- Model beats best simple baseline on F1: **True**.

## Temporal splits

| split      |   rows | start               | end                 |   positive_rate |
|:-----------|-------:|:--------------------|:--------------------|----------------:|
| train      |  63798 | 2026-05-06 00:00:00 | 2026-08-06 00:00:00 |        0.32048  |
| validation |  21266 | 2026-08-07 00:00:00 | 2026-09-06 00:00:00 |        0.316515 |
| test       |  21952 | 2026-09-07 00:00:00 | 2026-10-08 00:00:00 |        0.312272 |

## Test results

| model                        |   threshold |   rows |   positive_rate |   accuracy |   precision |   recall |     f1 |   roc_auc |   average_precision |
|:-----------------------------|------------:|-------:|----------------:|-----------:|------------:|---------:|-------:|----------:|--------------------:|
| Random Forest reference      |         0.4 |  21952 |          0.3123 |     0.6138 |      0.4353 |   0.7968 | 0.563  |    0.7244 |              0.5206 |
| Random Forest tuned          |         0.4 |  21952 |          0.3123 |     0.6185 |      0.4375 |   0.7762 | 0.5596 |    0.7248 |              0.5213 |
| Logistic Regression          |         0.4 |  21952 |          0.3123 |     0.6399 |      0.4506 |   0.6988 | 0.5479 |    0.7096 |              0.516  |
| Persistence baseline         |         0.5 |  21952 |          0.3123 |     0.6458 |      0.435  |   0.4496 | 0.4422 |    0.5984 |              0.3812 |
| Training prevalence baseline |         0.5 |  21952 |          0.3123 |     0.6877 |      0      |   0      | 0      |    0.5    |              0.3123 |

## Limitations

- A zero in the downloaded crash extract means no crash was present in the extract, not that no crash occurred in reality.
- If the Chicago crash CSV is capped at 50,000 records, temporal and spatial coverage may be biased.
- This pilot predicts recorded crash occurrence for grid-cell/day rows using prior crash counts and calendar/location features.
- Metrics are exploratory and do not establish an operational early-warning system.