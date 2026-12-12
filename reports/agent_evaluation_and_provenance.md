# UrbanPulse Agent Evaluation and Provenance Report

- Generated (UTC): 2026-10-10T18:44:06.121100+00:00
- Existing agent tests: **PASSED**
- Integration output files found: **5/5**
- Provenance JSON files found: **1**
- Valid JSON manifests: **1**

## Synthetic schema mapping benchmark

| method              |   correct |   total_cases |   accuracy_percent | evidence_type                                       |
|:--------------------|----------:|--------------:|-------------------:|:----------------------------------------------------|
| Exact-name baseline |         4 |            12 |              33.33 | Synthetic benchmark                                 |
| Alias-rule mapping  |        12 |            12 |             100    | Synthetic benchmark; rules defined in this notebook |

## Integration coverage checks

| dataset              | path                                                 | exists   |   rows |   columns |   matched_records |   match_rate_percent | notes                       |
|:---------------------|:-----------------------------------------------------|:---------|-------:|----------:|------------------:|---------------------:|:----------------------------|
| crashes_clean        | data/processed/chicago_crashes_clean.csv             | True     |  50000 |        16 |               nan |               nan    | Loaded                      |
| crashes_weather      | data/processed/chicago_crashes_with_weather.csv      | True     |  50000 |        22 |             48599 |                97.2  | Match flag: weather_matched |
| crashes_weather_pm25 | data/processed/chicago_crashes_weather_pm25.csv      | True     |  50000 |        24 |             48492 |                96.98 | Match flag: pm25_matched    |
| spatial_ready        | data/processed/chicago_crashes_spatial_ready.csv     | True     |  49385 |        24 |               nan |               nan    | Loaded                      |
| crashes_osm_features | data/processed/chicago_crashes_with_osm_features.csv | True     |  49385 |        33 |               nan |               nan    | Loaded                      |

## Limitations
- Schema mapping benchmark is synthetic and uses manually defined alias rules.
- Match rate measures whether a record has a match flag, not semantic correctness of the joined value.
- JSON parsing checks syntax only, not provenance completeness or truthfulness.
- Results do not establish that agent-assisted integration is generally superior without broader repeated benchmarks.
