# UrbanPulse Dependency Graph and Rule-Based Recommendations

- Dataset: `data\processed\chicago_crashes_with_osm_features.csv`
- Rows in integrated dataset: 49,385
- Records with known injury labels: 49,274
- Overall injury occurrence rate among recorded crashes: 0.1814
- Grouping fields analyzed: lighting_condition, weather_condition, trafficway_type, first_crash_type, osm_highway_type, osm_oneway, posted_speed_limit
- Review signals generated: 16

## Artifacts
- `urbanpulse_dependency_graph.png`
- `urbanpulse_dependency_edges.csv`
- `urbanpulse_injury_rates_by_group.csv`
- `urbanpulse_rule_based_recommendations.csv`
- `urbanpulse_recommendation_traceability_graph.png`

## Interpretation and limitations
- The dependency graph records data lineage, not causality.
- Injury rates are conditional on crashes already being recorded.
- Groups with at least 100 records and at least 1.25 times the overall injury rate are flagged for review.
- These thresholds are heuristic and do not replace confidence intervals, exposure adjustment, or formal significance testing.
- Missing data, reporting patterns, road exposure, time effects, and confounders may influence group rates.
- Recommendations are prompts for expert review, not automated instructions to change traffic infrastructure.
