# UrbanPulse: Complete Project Structure and Module Inventory

**Audit Date:** October 24, 2026  
**Project Title:** UrbanPulse: An Agent-Assisted Cross-Domain Explainable Urban Risk Analytics Framework  
**Project Root:** `C:\Users\Hp\Downloads\UrbanPulse`  
**Audit Scope:** Source code, directories, models, datasets, test suites, API routes, and frontend components.

---

## 1. Directory Structure Overview

The repository is organized as a decoupled full-stack urban data analytics and machine learning application with an agentic local intelligence layer:

```
UrbanPulse/
├── backend/                        # FastAPI REST API application
│   ├── app/
│   │   ├── api/routes/             # 12 Modular API routers
│   │   │   ├── alerts.py           # Threshold-based alerts & investigations
│   │   │   ├── assistant.py        # LangGraph/Ollama conversational agent endpoint
│   │   │   ├── crashes.py          # Crash record querying and spatial slices
│   │   │   ├── explainability.py   # Global & local SHAP attributions
│   │   │   ├── live.py             # Live data feeds & cache refresh
│   │   │   ├── network.py          # OSM corridor extraction & scenario simulation
│   │   │   ├── prediction.py       # Retrospective injury inference endpoint
│   │   │   ├── provenance.py       # Data pipeline health & validation manifest
│   │   │   ├── research.py         # Empirical benchmark results & model metrics
│   │   │   ├── scenarios.py        # Speed/weather/lighting counterfactual simulation
│   │   │   ├── spatial.py          # Hexbin & spatial aggregation
│   │   │   └── studio.py           # Cross-domain join workbench & alignment
│   │   ├── core/                   # Application config & settings (`config.py`)
│   │   ├── schemas/                # Pydantic v2 data transfer objects (DTOs)
│   │   └── services/               # Domain business logic & data service loaders
│   └── tests/                      # Pytest suite (79 tests across API & services)
├── frontend/                       # Vite + React 18 + TypeScript + Tailwind CSS UI
│   ├── public/                     # Static assets
│   ├── src/
│   │   ├── components/             # Reusable UI widgets, layout, navigation, charts
│   │   │   ├── layout/             # AppLayout, Sidebar, Header, Breadcrumbs
│   │   │   ├── ui/                 # MetricCard, StatusBadge, ProvenanceBadge
│   │   │   └── viz/                # Leaflet maps, Hexbin maps, Plotly wrappers
│   │   ├── pages/                  # 12 Primary module view components
│   │   ├── services/               # Axios/Fetch API client wrappers
│   │   ├── types/                  # TypeScript interface definitions
│   │   ├── App.tsx                 # React Router v6 routing table
│   │   └── main.tsx                # React DOM root entrypoint
│   ├── package.json                # Frontend dependencies & scripts
│   └── vite.config.ts              # Vite proxy configuration (proxying `/api` -> `8000`)
├── src/urbanpulse/                 # Core Python scientific package
│   ├── agents/                     # LangGraph workflow, state, tools, Ollama agent
│   │   ├── langgraph_assistant.py  # 6-node state graph & execution loop
│   │   ├── llm_reasoning_agent.py  # Local Ollama client with HTTP timeout management
│   │   ├── orchestrator.py         # Multi-agent coordination & fallback logic
│   │   ├── prompts.py              # System prompts & schema extraction prompts
│   │   └── tools.py                # 8 Grounded Python tool functions
│   ├── ingestion/                  # Data downloaders & extractors (NOAA, OpenAQ, Chicago)
│   ├── models/                     # ML training, evaluation, tuning, SHAP generation
│   ├── network/                    # OSMnx/NetworkX corridor extraction & KDTree matcher
│   ├── spatial/                    # Spatial indexing & coordinate projection utilities
│   └── utils/                      # Logging, metrics, file helpers
├── data/
│   ├── raw/                        # Immutable raw data snapshots
│   │   ├── chicago_crashes/        # 50,000 crash records (May 5 – Oct 9, 2026)
│   │   ├── noaa_weather/           # 152 daily weather records (Chicago Midway)
│   │   ├── openaq/                 # 153 daily PM2.5 records (Station 10769)
│   │   └── openstreetmap/          # Chicago road network (`.graphml`, 40.6 MB)
│   └── processed/                  # Preprocessed, spatial-ready, joined datasets
├── models/                         # Serialized Scikit-learn & Joblib model artifacts
│   ├── urbanpulse_rf_expanded_crash_osm.joblib # Production injury classifier
│   └── preprocessor.joblib         # ColumnTransformer artifact
├── reports/                        # Evaluation metrics, ablation logs, SHAP artifacts
│   ├── ieee_audit/                 # [NEW] Audit & IEEE Dossier outputs
│   └── figures/                    # Visualization exports (PNG/SVG)
├── research/                       # Research documentation, milestones, specifications
│   ├── literature_review/          # Literature matrix (empty placeholder: 0 bytes)
│   └── references.bib              # Bibliography placeholder (empty: 0 bytes)
└── .env                            # Local environment configuration (Ollama, API ports)
```

---

## 2. Comprehensive Module Inventory (12 Modules)

UrbanPulse implements 12 distinct functional modules accessible via the frontend sidebar and backed by dedicated FastAPI endpoints and Python services.

### Module 1: City Overview (`/`)
- **Status:** Implemented & Verified
- **Purpose:** Macro-level dashboard summarizing Chicago urban mobility risk, injury prevalence, current environmental conditions, and high-level KPI trends.
- **Frontend Files:** `frontend/src/pages/OverviewPage.tsx`, `frontend/src/components/layout/AppLayout.tsx`
- **Backend Service:** `backend/app/api/routes/crashes.py`, `backend/app/services/crash_service.py`
- **Endpoints:** `GET /api/crashes/summary`, `GET /api/crashes/kpi`
- **Artifacts/Data:** `data/processed/chicago_crashes_spatial_ready.csv` (49,385 records)
- **Input:** None (or date range filter).
- **Output:** Total crashes (50,000 sample / 49,385 spatial), injury rate (18.14%), weather status, top crash types.
- **Verification:** Verified live via UI and backend unit tests.

### Module 2: Live Data Centre (`/live`)
- **Status:** Implemented & Verified
- **Purpose:** Live ingestion health monitor, polling status, cache TTL management, and active external API connectivity diagnostics (Chicago Open Data, NOAA, OpenAQ).
- **Frontend Files:** `frontend/src/pages/LiveFeedPage.tsx`, `frontend/src/components/ui/StatusBadge.tsx`
- **Backend Service:** `backend/app/api/routes/live.py`, `backend/app/services/live_service.py`
- **Endpoints:** `GET /api/live/status`, `POST /api/live/refresh`
- **Artifacts/Data:** In-memory feed cache, `data/raw/` file metadata.
- **Input:** Trigger refresh payload.
- **Output:** Feed status (Available/Degraded/Cached), last poll timestamp, sync latency, record counts.
- **Verification:** Verified via backend tests (`test_live_routes.py`) and UI rendering.

### Module 3: Data Workspace (`/workspace`)
- **Status:** Implemented & Verified
- **Purpose:** Tabular data exploration, schema inspection, feature distribution profiling, and data quality summary.
- **Frontend Files:** `frontend/src/pages/WorkspacePage.tsx`
- **Backend Service:** `backend/app/api/routes/crashes.py`, `backend/app/services/crash_service.py`
- **Endpoints:** `GET /api/crashes/records`, `GET /api/crashes/schema`
- **Artifacts/Data:** `data/raw/chicago_crashes/chicago_crashes_sample.csv`, `data/processed/chicago_crashes_spatial_ready.csv`
- **Input:** Pagination parameters (`limit`, `offset`, `sort_by`, `filter`).
- **Output:** Paginated record JSON with column datatypes, null counts, and summary statistics.
- **Verification:** Verified via interactive table navigation and API test assertions.

### Module 4: Geographic Risk Explorer (`/explorer`)
- **Status:** Implemented & Verified
- **Purpose:** Spatial visualization of crash density, injury hot-spots, and spatial risk clusters using Leaflet map tiles and Hexbin aggregation.
- **Frontend Files:** `frontend/src/pages/RiskExplorerPage.tsx`, `frontend/src/components/viz/LeafletMap.tsx`, `HexbinLayer.tsx`
- **Backend Service:** `backend/app/api/routes/spatial.py`, `backend/app/services/spatial_service.py`
- **Endpoints:** `GET /api/spatial/hexbins`, `GET /api/spatial/hotspots`
- **Artifacts/Data:** `data/processed/chicago_crashes_spatial_ready.csv`
- **Input:** Bounding box (`min_lat`, `max_lat`, `min_lon`, `max_lon`), hexbin resolution.
- **Output:** GeoJSON FeatureCollection of hexagonal risk polygons with crash counts and injury ratios.
- **Verification:** Verified via frontend map rendering and backend test assertions.

### Module 5: Cross-Domain Studio (`/studio`)
- **Status:** Implemented & Verified
- **Purpose:** Multi-modal data fusion workbench allowing interactive joining of crash records with meteorological (NOAA), air quality (OpenAQ), and topological road network (OSM) features.
- **Frontend Files:** `frontend/src/pages/CrossDomainStudioPage.tsx`
- **Backend Service:** `backend/app/api/routes/studio.py`, `backend/app/services/studio_service.py`
- **Endpoints:** `GET /api/studio/join-status`, `POST /api/studio/align`
- **Artifacts/Data:** `data/processed/chicago_crashes_with_weather.csv`, `chicago_crashes_with_osm_features.csv`
- **Input:** Domain selection flags, join tolerance window.
- **Output:** Alignment statistics (97.20% weather coverage, 96.98% PM2.5 coverage, 98.77% OSM coverage), cardinality validation flags.
- **Verification:** Verified via backend tests and report cross-referencing.

### Module 6: Research Evaluation (`/evaluation`)
- **Status:** Implemented & Verified
- **Purpose:** Comparative presentation of experimental results across 15 model configurations (Logistic Regression, Decision Tree, Random Forest across 5 feature tiers), statistical tests, and ablation analyses.
- **Frontend Files:** `frontend/src/pages/ResearchEvaluationPage.tsx`
- **Backend Service:** `backend/app/api/routes/research.py`, `backend/app/services/research_service.py`
- **Endpoints:** `GET /api/research/metrics`, `GET /api/research/ablation`, `GET /api/research/statistical-tests`
- **Artifacts/Data:** `reports/final_model_comparison.csv`, `reports/controlled_experiments_metrics.csv`, `reports/controlled_experiments_summary.json`
- **Input:** Model selection, metric filter (F1, ROC-AUC, Recall).
- **Output:** Performance comparison tables, paired difference confidence intervals, McNemar test results.
- **Verification:** Verified by checking JSON outputs directly matching underlying CSV/JSON files.

### Module 7: Prediction Lab (`/prediction`)
- **Status:** Implemented & Verified
- **Purpose:** Interactive what-if inference sandbox for predicting injury occurrence conditional on crash parameters using the trained Random Forest model.
- **Frontend Files:** `frontend/src/pages/PredictionLabPage.tsx`
- **Backend Service:** `backend/app/api/routes/prediction.py`, `backend/app/services/prediction_service.py`
- **Endpoints:** `POST /api/prediction/predict-injury`
- **Artifacts/Data:** `models/urbanpulse_rf_expanded_crash_osm.joblib`
- **Input:** 11 crash/environment/road features (speed limit, weather condition, first crash type, highway type, hour, etc.).
- **Output:** Injury probability score (0.0 to 1.0), binary prediction based on calibrated threshold (0.47), confidence interval, risk categorization.
- **Verification:** Verified live via API testing with real payload returning valid inference.

### Module 8: Explainable AI (`/xai`)
- **Status:** Implemented & Verified
- **Purpose:** Transparent model interpretation providing global Tree SHAP summary plots and local single-incident feature attribution breakdowns.
- **Frontend Files:** `frontend/src/pages/ExplainableAIPage.tsx`
- **Backend Service:** `backend/app/api/routes/explainability.py`, `backend/app/services/explainability_service.py`
- **Endpoints:** `GET /api/explainability/global`, `POST /api/explainability/local`
- **Artifacts/Data:** `reports/shap_feature_importance.csv`, `reports/shap_values_sample.csv`, `reports/urbanpulse_injury_rates_by_group.csv`
- **Input:** Feature vector for local explanation.
- **Output:** Global feature importance ranking (Pedestrian/Cyclist first crash types dominate), local SHAP waterfall values.
- **Verification:** Verified via backend tests and inspection of generated SHAP CSV files.

### Module 9: Alerts & Investigations (`/alerts`)
- **Status:** Implemented & Verified
- **Purpose:** Anomaly detection and automated alert generation for high-risk corridors, sudden injury spikes, and adverse weather conditions.
- **Frontend Files:** `frontend/src/pages/AlertsPage.tsx`
- **Backend Service:** `backend/app/api/routes/alerts.py`, `backend/app/services/alert_service.py`
- **Endpoints:** `GET /api/alerts/active`, `GET /api/alerts/history`, `POST /api/alerts/acknowledge`
- **Artifacts/Data:** Synthesized alerts derived from spatial-temporal crash thresholds and corridor risk profiles.
- **Input:** Severity filter, corridor filter.
- **Output:** List of structured alerts with severity levels (Critical, Warning, Info), timestamp, location, and recommended mitigations.
- **Verification:** Verified in Phase 7 implementation report and unit tests.

### Module 10: Network & Scenarios (`/scenarios`)
- **Status:** Implemented & Verified
- **Purpose:** Counterfactual scenario modeling (e.g., speed limit reductions, weather worsening, lighting interventions) along specific Chicago arterial corridors extracted from OpenStreetMap.
- **Frontend Files:** `frontend/src/pages/NetworkScenariosPage.tsx`
- **Backend Service:** `backend/app/api/routes/network.py`, `backend/app/api/routes/scenarios.py`, `backend/app/services/network_service.py`
- **Endpoints:** `GET /api/network/corridors`, `POST /api/scenarios/simulate`
- **Artifacts/Data:** `data/raw/openstreetmap/chicago_road_network.graphml`, corridor profile definitions (Michigan Ave, Western Ave, Halsted St, Pulaski Rd, Cicero Ave).
- **Input:** Corridor ID, intervention type (speed reduction -5/-10 mph, lighting upgrade).
- **Output:** Simulated change in baseline injury probability, delta risk, estimated injury reduction percentage.
- **Verification:** Verified via backend routes returning real corridor profiles and simulation results.

### Module 11: UrbanPulse Assistant (`/assistant`)
- **Status:** Implemented & Verified
- **Purpose:** Conversational urban intelligence interface powered by a 6-node LangGraph state machine orchestrating a local Ollama LLM (`qwen2.5:latest`) grounded by 8 verified analytical tools.
- **Frontend Files:** `frontend/src/pages/AssistantPage.tsx`, `frontend/src/components/ui/ProvenanceBadge.tsx`
- **Backend Service:** `backend/app/api/routes/assistant.py`, `backend/app/services/assistant_service.py`, `src/urbanpulse/agents/langgraph_assistant.py`, `src/urbanpulse/agents/llm_reasoning_agent.py`
- **Endpoints:** `POST /api/assistant/chat`, `GET /api/assistant/health`
- **Artifacts/Data:** Multi-turn conversation state, 8 backend domain tools.
- **Input:** User message string, optional session ID.
- **Output:** Assistant response string, `execution_mode` ("ollama_langgraph" vs "deterministic_fallback"), citations list, executed graph node trace.
- **Verification:** Independently verified at runtime. Generates grounded answers in 8.11s via `qwen2.5:latest`.

### Module 12: Provenance & Health (`/provenance`)
- **Status:** Implemented & Verified
- **Purpose:** Data lineage tracker, file hash verification, integration manifest viewer, and dataset schema compliance auditor.
- **Frontend Files:** `frontend/src/pages/ProvenanceHealthPage.tsx`
- **Backend Service:** `backend/app/api/routes/provenance.py`, `backend/app/services/provenance_service.py`
- **Endpoints:** `GET /api/provenance/manifest`, `GET /api/provenance/integrity`
- **Artifacts/Data:** `reports/urbanpulse_project_audit.json`, file hashes of raw and processed CSVs.
- **Input:** None.
- **Output:** SHA-256 hashes, record counts, missingness audit, transformation pipeline stage manifests.
- **Verification:** Verified via backend tests (`test_provenance_routes.py`) and UI table display.

---

## 3. Summary of Status Classifications

| Module | Implementation Status | Independent Runtime Verification | Automated Test Coverage |
| :--- | :--- | :--- | :--- |
| 1. City Overview | Implemented & Verified | Yes (Live API + UI confirmed) | Yes (Backend unit & route tests) |
| 2. Live Data Centre | Implemented & Verified | Yes (Live API + UI confirmed) | Yes (Backend route tests) |
| 3. Data Workspace | Implemented & Verified | Yes (Live API + UI confirmed) | Yes (Data access tests) |
| 4. Geographic Risk Explorer | Implemented & Verified | Yes (Live API + Map confirmed) | Yes (Spatial tests) |
| 5. Cross-Domain Studio | Implemented & Verified | Yes (Live API + UI confirmed) | Yes (Integration tests) |
| 6. Research Evaluation | Implemented & Verified | Yes (Live API + UI confirmed) | Yes (Report verification tests) |
| 7. Prediction Lab | Implemented & Verified | Yes (Live API + Model inference) | Yes (Model prediction tests) |
| 8. Explainable AI | Implemented & Verified | Yes (Live API + SHAP artifacts) | Yes (SHAP loading tests) |
| 9. Alerts & Investigations | Implemented & Verified | Yes (Live API confirmed) | Yes (Alert service tests) |
| 10. Network & Scenarios | Implemented & Verified | Yes (Live API + Graph simulation) | Yes (Network simulation tests) |
| 11. UrbanPulse Assistant | Implemented & Verified | Yes (Live Ollama LangGraph trace) | Yes (Agent & Tool unit tests) |
| 12. Provenance & Health | Implemented & Verified | Yes (Live API + UI confirmed) | Yes (Integrity check tests) |

*Audit Finding:* All 12 modules defined in the roadmap are fully implemented in the codebase, integrated into the navigation system, backed by working backend routes, and covered by passing automated tests.
