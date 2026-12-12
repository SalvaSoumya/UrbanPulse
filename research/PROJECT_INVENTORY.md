# UrbanPulse — Project Inventory & Asset Catalog

**Project Title:** UrbanPulse: An Agent-Assisted Cross-Domain Explainable Urban Risk Analytics Framework  
**Discovery Date:** October 2026  
**Audited Location:** `c:\Users\Hp\Downloads\UrbanPulse`  
**Phase:** Phase 1 — Project Discovery & Architecture Audit

---

## 1. Executive Summary & Root Inspection

The UrbanPulse project is a hybrid machine-learning and data-engineering research framework focused on urban risk analytics in Chicago, IL. It encompasses data ingestion from municipal open data, spatial and weather feature enrichment, machine-learning models for crash injury risk, an exploratory pilot for future-crash occurrence, explainability via SHAP, a Streamlit dashboard, a nascent FastAPI backend, and an initial set of deterministic data-integration agents.

### Core Environment & Tooling
- **Project Root:** `c:\Users\Hp\Downloads\UrbanPulse`
- **Primary Python Virtual Environment:** `.venv` (Python 3.11.9, 64-bit Windows)
  - Key installed packages: `fastapi 0.143.0`, `uvicorn 0.54.0`, `pydantic 2.14.0`, `streamlit 1.65.0`, `scikit-learn 1.9.1`, `xgboost 3.2.0`, `shap 0.51.0`, `networkx 3.6.1`, `osmnx 2.1.1`, `geopandas 1.2.0`, `shapely 2.2.0`, `plotly 7.1.0`, `pandas 3.0.6`, `numpy 2.4.6`, `pytest 9.1.1`.
  - Core package `urbanpulse` is installed in editable development mode (`urbanpulse 0.0.0` pointing to project root).
- **Secondary Virtual Environment:** `.venv-1` (Python 3.14.6) — unconfigured, incomplete experimental venv. Should be ignored or retired.
- **Node.js Environment:** Node `v22.19.0`, npm `10.9.3`.

---

## 2. Directory Tree & Module Breakdown

Below is the verified status of every major directory and file across the repository:

```
UrbanPulse/
├── .env                                       # Local environment variables (NOAA credentials)
├── .env.example                               # Public environment template
├── .gitignore                                 # Git ignore definitions
├── Dockerfile.backend                         # [STUB: 0 bytes]
├── docker-compose.yml                         # [STUB: 0 bytes]
├── Makefile                                   # [STUB: 0 bytes]
├── pyproject.toml                             # [STUB: 0 bytes]
├── README.md                                  # [STUB: 0 bytes]
├── CHANGELOG.md, CITATION.cff, etc.           # Stubs (0 bytes)
│
├── backend/                                   # FastAPI Application
│   └── app/
│       ├── main.py                            # [ACTIVE: 766 B] FastAPI app, CORS, root & health endpoints
│       ├── api/
│       │   ├── router.py                      # [ACTIVE: 162 B] Main APIRouter mounting data_sources
│       │   └── routes/
│       │       ├── data_sources.py            # [ACTIVE: 1,594 B] GET /data-sources/ static list
│       │       ├── agents.py                  # [STUB: 0 bytes]
│       │       ├── analytics.py               # [STUB: 0 bytes]
│       │       ├── data_quality.py            # [STUB: 0 bytes]
│       │       ├── experiments.py             # [STUB: 0 bytes]
│       │       ├── explainability.py          # [STUB: 0 bytes]
│       │       ├── health.py                  # [STUB: 0 bytes]
│       │       └── ingestion.py               # [STUB: 0 bytes]
│       ├── core/                              # [STUBS: config.py, exceptions.py, logging.py - 0 bytes]
│       ├── dependencies/                      # [STUB: .gitkeep only]
│       ├── schemas/                           # [STUB: .gitkeep only]
│       └── services/                          # [STUB: .gitkeep only]
│
├── frontend/                                  # Scaffolded React/Vite/TS directory
│   ├── package.json                           # [STUB: 0 bytes]
│   ├── vite.config.ts                         # [STUB: 0 bytes]
│   ├── tsconfig.json                          # [STUB: 0 bytes]
│   └── src/                                   # [STUBS: all components, pages, layouts are 0 bytes]
│
├── urbanpulse_dashboard/                      # Existing Streamlit Application
│   ├── app.py                                 # [ACTIVE: 39,908 B] 1,006 lines, 9 interactive pages
│   └── requirements.txt                       # [ACTIVE: 53 B] Streamlit, pandas, numpy, plotly
│
├── src/urbanpulse/                            # Python Core Package (editable)
│   ├── __init__.py                            # [0 bytes]
│   ├── config.py                              # [STUB: 0 bytes]
│   ├── agents/
│   │   ├── validation_agent.py                # [ACTIVE: 1,940 B] Deterministic dataset validation
│   │   ├── schema_mapping_agent.py            # [ACTIVE: 2,538 B] Deterministic alias-based mapping
│   │   ├── integration_agent.py               # [ACTIVE: 3,637 B] Pipeline orchestrating validation + mapping
│   │   ├── collection_agent.py                # [STUB: 0 bytes]
│   │   └── orchestrator.py                    # [STUB: 0 bytes]
│   ├── explainability/
│   │   └── shap_explainer.py                  # [STUB: 0 bytes]
│   ├── features/
│   │   └── engineering.py                     # [ACTIVE: 1,876 B] Crash timestamp, coordinate, injury cleaning
│   ├── graph/
│   │   └── urban_dependencies.py              # [STUB: 0 bytes]
│   ├── ingestion/                             # [STUBS: base, chicago, noaa, openaq, osm - 0 bytes]
│   ├── integration/                           # [STUBS: canonical_schema, join_engine, spatial, temporal - 0 bytes]
│   ├── models/
│   │   ├── baselines.py                       # [ACTIVE: 1,370 B] Target feasibility inspector
│   │   ├── evaluate.py                        # [ACTIVE: 2,102 B] DummyClassifier majority baseline
│   │   ├── predict.py                         # [STUB: 0 bytes]
│   │   └── train.py                           # [ACTIVE: 6,471 B] Crash-only & Weather Logistic Regression
│   ├── monitoring/
│   │   └── provenance.py                      # [ACTIVE: 1,661 B] SHA256 file hashing & manifest creation
│   ├── recommendations/
│   │   └── rule_engine.py                     # [STUB: 0 bytes]
│   └── validation/
│       ├── quality_checks.py                  # [ACTIVE: 2,896 B] Conventional dataset quality assessment
│       ├── anomaly_checks.py                  # [STUB: 0 bytes]
│       └── schema_checks.py                   # [STUB: 0 bytes]
│
├── data/                                      # Data Repository
│   ├── raw/
│   │   ├── chicago_crashes/chicago_crashes_sample.csv  # [11.8 MB] 50,000 raw crash records
│   │   ├── noaa_weather/chicago_midway_daily_weather.csv # [4.6 KB] 152 daily weather rows
│   │   ├── openaq/chicago_pm25_daily.csv      # [2.6 KB] 153 daily PM2.5 rows
│   │   └── openstreetmap/chicago_road_network.graphml  # [42.5 MB] Road network graph
│   ├── manifests/
│   │   └── chicago_crashes_manifest.json      # [2.4 KB] SHA256 provenance manifest
│   ├── interim/
│   │   ├── chicago_crashes_mapped.csv         # [12.0 MB] 50,000 mapped records
│   │   └── chicago_crashes_quality_report.csv # [413 B] Quality metrics table
│   └── processed/
│       ├── chicago_crashes_clean.csv          # [13.1 MB] 50,000 cleaned rows
│       ├── chicago_crashes_with_weather.csv   # [14.6 MB] 50,000 rows (48,599 matched)
│       ├── chicago_crashes_weather_pm25.csv   # [15.0 MB] 50,000 rows (48,492 matched)
│       ├── chicago_crashes_spatial_ready.csv  # [14.8 MB] 49,385 geocoded in-bounds rows
│       ├── chicago_crashes_with_osm.csv       # [17.5 MB] 49,385 rows with nearest OSM nodes
│       └── chicago_crashes_with_osm_features.csv # [20.4 MB] 49,385 rows with OSM road attributes
│
├── models/
│   └── urbanpulse_rf_expanded_crash_osm.joblib # [373.2 MB] Serialized RF Pipeline, threshold=0.47, 11 features
│
├── experiments/
│   ├── agent_evaluation/                      # Agent coverage, benchmarks, manifests
│   ├── agent_vs_conventional/                 # Validation agent runs, comparison scripts
│   ├── baselines/                             # Baseline metrics
│   └── evaluation/                            # 8 CSV comparison reports across models & features
│
├── reports/                                   # Verified Evaluation & Visualization Outputs
│   ├── final_model_comparison.csv             # [3.2 KB] 16 model comparison rows
│   ├── shap_feature_importance.csv            # [5.2 KB] Mean |SHAP| values
│   ├── shap_global_importance.png             # [165 KB] Feature bar chart
│   ├── shap_summary.png                       # [236 KB] Beeswarm summary plot
│   ├── urbanpulse_rule_based_recommendations.csv # [4.9 KB] 17 rule-based signals
│   ├── urbanpulse_dependency_edges.csv        # [740 B] 9 lineage edges
│   ├── urbanpulse_dependency_graph.png        # [222 KB] Architecture graph
│   ├── urbanpulse_recommendation_traceability_graph.png # [568 KB] Signal lineage graph
│   ├── urbanpulse_model_validity_audit.json   # [3.1 KB] Target & feature audit
│   ├── urbanpulse_project_audit.json          # [5.7 KB] Ingested datasets audit
│   ├── agent_evaluation_summary.json          # [1.3 KB] Unit test & synthetic benchmark summary
│   └── future_crash_validation/               # Pilot reports, confusion/metrics, split summaries
│
├── notebooks/                                 # Jupyter Research Notebooks
│   ├── UrbanPulse_Agent_Evaluation_Provenance.ipynb
│   ├── UrbanPulse_Dependency_Graph_Recommendations.ipynb
│   ├── UrbanPulse_Focused_Validation_Baselines_Tuning.ipynb
│   └── UrbanPulse_Future_Crash_Prediction_Pilot.ipynb
│
├── scripts/                                   # Standalone Executable Python Utilities
│   ├── audit_project.py                       # Validates all datasets and shapes
│   ├── audit_model_validity.py                # Audits target leakage and missingness
│   ├── finalize_model_results.py              # Evaluates model metrics and generates plots
│   ├── integrate_weather.py                   # Joins NOAA daily weather with crashes
│   ├── download_data.py                       # Socrata API downloader (50k limit)
│   ├── download_noaa_weather.py               # NOAA CDO v2 API downloader
│   ├── find_noaa_station.py                   # Station locator utility
│   ├── check_noaa_coverage.py                 # Date coverage checker
│   └── check_weather_merge.py                 # Join rate verification
│
├── tests/                                     # Automated Test Suite
│   ├── conftest.py                            # [0 bytes]
│   └── agents/
│       ├── test_schema_mapping_agent.py       # [ACTIVE: 814 B] 2 unit tests (Passed)
│       └── test_validation_agent.py           # [ACTIVE: 923 B] 2 unit tests (Passed)
│
└── research/                                  # Research documentation and deliverables
```

---

## 3. Data Ingestion & Transformation Pipeline (Data Flow)

The data pipeline connects raw extracts to modeling and dashboard layers:

```
[Chicago Socrata API] (scripts/download_data.py)
         │
         ▼
[data/raw/chicago_crashes/chicago_crashes_sample.csv] (50,000 rows)
         │
         ├──────────────────────────────┐
         ▼                              ▼
(src/urbanpulse/agents/integration_agent.py)  (src/urbanpulse/features/engineering.py)
         │                              │
         ▼                              ▼
[data/interim/chicago_crashes_mapped.csv]     [data/processed/chicago_crashes_clean.csv]
                                                │
                 ┌──────────────────────────────┤
                 │                              │
[NOAA Midway Weather] (download_noaa_weather.py)│
                 │                              │
                 ▼                              ▼
  [chicago_midway_daily_weather.csv] ──► (scripts/integrate_weather.py)
                                                │
                                                ▼
                                 [chicago_crashes_with_weather.csv] (97.2% matched)
                                                │
   [OpenAQ PM2.5] ──────────────────────────────┤
                                                ▼
                                 [chicago_crashes_weather_pm25.csv] (96.98% matched)
                                                │
                                                ▼ Filter valid coords (lat/lon in Chicago bounds)
                                 [chicago_crashes_spatial_ready.csv] (49,385 rows)
                                                │
 [OSM Road Graph] (chicago_road_network.graphml)│
                                                ▼
                                 [chicago_crashes_with_osm.csv] (Nearest node/edge/dist)
                                                │
                                                ▼
                                 [chicago_crashes_with_osm_features.csv] (Highway type, lanes, speed)
                                                │
                       ┌────────────────────────┴────────────────────────┐
                       ▼                                                 ▼
             [Injury Risk Modeling]                           [Future Crash Pilot]
          (models/train.py & Notebooks)               (Temporal grid-cell aggregation)
                       │                                                 │
                       ▼                                                 ▼
     [models/urbanpulse_rf_expanded...joblib]         [reports/future_crash_validation/...]
```

---

## 4. Model Artifacts & Evaluation Summary

### A. Injury Prediction Model (Target: `injuries_total > 0` conditional on recorded crash)
- **Serialized Artifact:** `models/urbanpulse_rf_expanded_crash_osm.joblib` (373 MB).
- **Structure:** Dictionary containing fitted scikit-learn `Pipeline`, feature lists, decision threshold (`0.47`), chronological split metadata, and reproduction flag.
- **Features (11):**
  - Categorical (6): `weather_condition`, `lighting_condition`, `first_crash_type`, `trafficway_type`, `osm_highway_type`, `osm_oneway`.
  - Numeric (5): `posted_speed_limit`, `hour`, `dayofweek`, `month`, `day`.
- **Chronological Split:**
  - Fit: 31,535 records (through 2026-08-13 15:15:00 UTC).
  - Validation: 7,884 records (through 2026-09-07 11:30:00 UTC).
  - Test: 9,855 records (through 2026-10-09 01:30:00 UTC).
- **Performance in Reports (`final_model_comparison.csv`):**
  - Logistic Regression (Expanded crash + weather + PM2.5 + OSM): Test F1 = 0.4935, ROC-AUC = 0.7894, PR-AUC = 0.5437 (threshold = 0.62).
  - Random Forest (Expanded crash + OSM): Test F1 = 0.4971, ROC-AUC = 0.7868, PR-AUC = 0.5328 (threshold = 0.59).
  - Majority-class baseline: Test F1 = 0.0000, Accuracy = 0.8186 (prevalence ~18.1%).

### B. Future-Crash Occurrence Pilot (Target: binary crash occurrence in grid-cell on day $t+1$)
- **Task:** Predicts whether at least one crash is recorded in a geographic grid cell on the next day, based on prior crash counts and temporal indicators.
- **Data Scope:** 107,016 grid-cell/day observations across 158 dates. 72,788 zero-crash grid-days (68.0%).
- **Performance:**
  - Random Forest reference: Test F1 = 0.5630, ROC-AUC = 0.7244 (threshold = 0.40).
  - Persistence baseline: Test F1 = 0.4422.
  - Prevalence baseline: Test F1 = 0.0000.
- **Critical Separation:** This task operates on space-time grid aggregates. It is strictly separated from the retrospective injury prediction task.

---

## 5. Current Dashboard Architecture (Streamlit)

`urbanpulse_dashboard/app.py` is a single file of 1,006 lines implementing 9 functional workspaces:
1. **City Overview:** Fetches live records from the Chicago Data Portal API, calculates 24-hour shift signals, displays KPIs, time-trend charts, data-readiness donut chart, and recommendation queue.
2. **Geographic Risk Explorer:** Renders crash coordinates on a Plotly map (`px.scatter_map`), provides sample size sliders, and plots crash-type distributions.
3. **Prediction Lab:** Displays model comparison tables and charts from saved CSV reports (`final_model_comparison.csv` and future-crash pilot CSV).
4. **Cross-Domain Analysis:** Allows pairwise exploration of environmental and road attributes against crash variables with a custom NumPy-based linear trendline.
5. **Explainable AI:** Displays SHAP global importance, summary beeswarm plots, and feature importance bar charts.
6. **Recommendations & Alerts:** Displays 17 rule-based risk signals with search, filtering, and CSV download.
7. **Network & Simulation:** Displays data lineage graphs and slider controls for hypothetical scenarios (currently UI-only, no active simulation execution).
8. **Data Upload & Quality:** Accepts CSV/JSON file uploads up to 20MB, computes in-memory profiling, coordinate checks, and missingness reports without overwriting disk data.
9. **Provenance & Health:** Audits 12 tracked disk artifacts, checks their existence and file sizes, and presents research limitations.

---

## 6. Current Backend State (FastAPI)

- Located in `backend/app/main.py`.
- Configured with CORS for `http://localhost:5173`.
- Endpoints currently active:
  - `GET /` — API greeting and status.
  - `GET /health` — Simple health check `{"status": "healthy"}`.
  - `GET /api/data-sources/` — Static list of 4 planned data sources.
- Endpoints stubbed (empty files): `agents.py`, `analytics.py`, `data_quality.py`, `experiments.py`, `explainability.py`, `health.py`, `ingestion.py`.
- Independent execution: Can run independently of Streamlit via `uvicorn backend.app.main:app`. Does not currently load data or model files into memory.
