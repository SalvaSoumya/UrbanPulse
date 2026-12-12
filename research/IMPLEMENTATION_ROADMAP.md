# UrbanPulse — Safe React Migration & Implementation Roadmap

**Project:** UrbanPulse: An Agent-Assisted Cross-Domain Explainable Urban Risk Analytics Framework  
**Document:** Deliverable D — Implementation Roadmap  
**Date:** October 2026  
**Auditor / Architect:** Automated Discovery & Architecture Audit (Phase 1)

---

## 1. Roadmap Strategy & Guardrails

To ensure safety, scientific integrity, and continuity of operations:
- **Zero Disruption Policy:** The existing Streamlit dashboard (`urbanpulse_dashboard/app.py`) must remain runnable and completely unmodified during all initial frontend and backend development.
- **Evidence-First Verification:** Each milestone concludes with automated tests, API verification, and UI visual proof before subsequent milestones commence.
- **No Parallel Model Rewrites:** Machine-learning logic reuses the exact scikit-learn models and preprocessing pipelines already validated in the notebooks and serialized under `models/`.
- **Target Separation Enforced:** Retrospective crash injury predictions and prospective future-crash grid predictions are built into distinct endpoints and distinct UI views.

---

## 2. Phased Milestone Breakdown

```
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 1: React Scaffolding, FastAPI Core & City Overview           │
│   • Clean Vite/React/TS setup in frontend/                             │
│   • FastAPI endpoints for /health, /analytics/overview, /live-crashes  │
│   • High-fidelity City Overview page with real API data                │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 2: Geographic Risk Explorer & Cross-Domain Studio            │
│   • React Leaflet interactive map with clustered points & filters      │
│   • Recharts for time series & crash type distributions                │
│   • Cross-Domain correlation explorer with trendlines & missingness    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 3: Prediction Lab & SHAP Explainability Engine               │
│   • Wire FastAPI to models/urbanpulse_rf_expanded_crash_osm.joblib     │
│   • Interactive scenario injury scoring & SHAP feature contributions   │
│   • Separate tab for Future-Crash Occurrence Pilot benchmarks          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 4: Alert Centre, Evidence Queue & Investigation Workbench    │
│   • Rule-based recommendations table with filtering and CSV export     │
│   • Bounding-box spatial query workbench with local context extraction │
│   • Investigation dossier generator                                    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 5: Local Ollama & LangGraph Agent Architecture               │
│   • LangGraph workflow setup with local Ollama runtime                 │
│   • Semantic Schema Mapping Agent with dense embeddings + alias rules  │
│   • Tool-calling guardrails with Pydantic schema validation            │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 6: Network Studio & Scenario Simulation Engine               │
│   • GraphML road network parsing & node/edge metrics                   │
│   • Dependency lineage visualization                                   │
│   • Controlled what-if adjustment parameters with explicit assumptions │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 7: Verification, Documentation, & Retirement of Streamlit    │
│   • Comprehensive end-to-end regression test suite                     │
│   • Production build audit (npm run build, uvicorn production config)  │
│   • Streamlit dashboard formally retired after parity certification   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Milestone Specifications

### Milestone 1: React Scaffolding, FastAPI Core & City Overview (Phase 2 Focus)
- **Goal:** Establish a working, production-grade React application communicating seamlessly with FastAPI, delivering a polished City Overview workspace.
- **Dependencies:** Node v22, Python 3.11 `.venv`, existing `data/processed/chicago_crashes_clean.csv`.
- **Backend Tasks:**
  - Implement `backend/app/services/crash_service.py` to load and cache processed crash data.
  - Implement `GET /api/analytics/overview` returning record counts, injury rate, coordinate completeness, and time trends.
  - Implement `GET /api/ingestion/live-crashes` wrapping the Chicago Socrata live API with 60s in-memory caching and 24-hour delta calculations.
  - Implement `GET /api/health/artifacts` returning availability and status of tracked project files.
- **Frontend Tasks:**
  - Initialize clean React 18 + Vite + TypeScript in `frontend/`.
  - Install and configure Tailwind CSS, Lucide React, and Recharts.
  - Build foundational layout: Navy Sidebar (`#10243A`), Top Header with live status beacon, and Light Workspace (`#F8FAFC`).
  - Implement `CityOverviewPage` featuring:
    - Hero banner with operational status and research caveats.
    - Live feed status card with publication latency gauge and 24-hour trend badge.
    - KPI cards: Total Records, Injury Prevalence, Mappable Records, Tracked Artifacts.
    - Recharts time series (Daily, Weekly, Monthly aggregations).
    - Data readiness status chart.
    - Empty, loading, and API-failure error states.
- **Acceptance Criteria:**
  - `npm run dev` and `uvicorn backend.app.main:app` run simultaneously without errors.
  - Frontend loads real metrics from FastAPI; zero hardcoded statistics in UI.
  - Live API fetch failure degrades gracefully without crashing the UI.
  - Streamlit dashboard remains untouched and fully runnable on its own port.

---

### Milestone 2: Geographic Risk Explorer & Cross-Domain Studio
- **Goal:** Provide responsive spatial exploration and cross-domain data analysis.
- **Dependencies:** Milestone 1 complete, `chicago_crashes_spatial_ready.csv`, `chicago_crashes_weather_pm25.csv`, `chicago_crashes_with_osm_features.csv`.
- **Backend Tasks:**
  - Implement `GET /api/spatial/crashes` with bounding box (`min_lat`, `max_lat`, `min_lon`, `max_lon`), sampling limit (`max_points`), and category filters.
  - Implement `GET /api/analytics/cross-domain` returning paired numeric arrays, Pearson correlation, and regression parameters computed via `np.polyfit`.
  - Implement `GET /api/analytics/column-completeness` returning missingness percentages across all integrated tables.
- **Frontend Tasks:**
  - Implement `GeographicExplorerPage` with React Leaflet:
    - Base map using Carto Positron / OSM tiles centered on Chicago (41.8781, -87.6298).
    - Clustered marker layer with color coding by `first_crash_type`.
    - Point limit slider (100 to 10,000) and crash type multiselect filter.
    - Top crash types horizontal bar chart.
  - Implement `CrossDomainPage` with Recharts:
    - Dynamic dropdowns for Variable A and Variable B across integrated datasets.
    - Scatter plot with overlaid linear trendline and Pearson $r$ card.
    - Column completeness table with color-coded missingness bars.
- **Acceptance Criteria:**
  - Map smoothly displays up to 5,000 points without browser stutter.
  - Bounding box filtering accurately updates charts.
  - Cross-domain correlation matches Python reference values to 4 decimal places.

---

### Milestone 3: Prediction Lab & SHAP Explainability Engine
- **Goal:** Connect real serialized scikit-learn models and explainability artifacts to interactive endpoints.
- **Dependencies:** `models/urbanpulse_rf_expanded_crash_osm.joblib`, `reports/final_model_comparison.csv`, `reports/shap_*.csv`, `reports/future_crash_validation/`.
- **Backend Tasks:**
  - Implement `backend/app/services/prediction_service.py`:
    - Load `urbanpulse_rf_expanded_crash_osm.joblib` at startup.
    - Provide `POST /api/predictions/injury` taking crash features, running the fitted sklearn Pipeline, applying the calibrated threshold (`0.47`), and returning probability + binary classification + feature contributions.
  - Implement `GET /api/models/comparison` serving the 16-experiment evaluation matrix.
  - Implement `GET /api/models/future-crash-pilot` serving prospective grid-day pilot benchmarks.
  - Implement `GET /api/explainability/shap-summary` serving global mean absolute SHAP values.
- **Frontend Tasks:**
  - Implement `PredictionLabPage`:
    - Interactive Scenario Tester: Form controls for speed limit, weather, lighting, road type, hour, day of week. Real-time probability prediction with risk classification badge.
    - Model Comparison Table: Recharts bar chart comparing F1 and ROC-AUC across feature groups.
    - Future-Crash Pilot Tab: Clear visual distinction emphasizing that future crash occurrence is a separate space-time target.
  - Implement `ExplainabilityPage`:
    - Global SHAP feature importance horizontal bar chart.
    - Local prediction explanation breakdown.
    - Prominent scientific caveat: explanations reflect model associations, not causal proof.
- **Acceptance Criteria:**
  - Submitting input features yields identical probability to the offline joblib pipeline.
  - Thresholding strictly follows `threshold = 0.47`.
  - Future crash occurrence and retrospective injury risk are visually and logically segregated.

---

### Milestone 4: Alert Centre, Evidence Queue & Investigation Workbench
- **Goal:** Operationalize rule-based risk alerts with transparent evidence and spatial inspection.
- **Dependencies:** `reports/urbanpulse_rule_based_recommendations.csv`.
- **Backend Tasks:**
  - Implement `GET /api/alerts/` returning the 17 audited rule-based signals.
  - Implement `GET /api/investigation/query` allowing spatial bounding-box drilldowns.
  - Implement `POST /api/investigation/dossier` generating downloadable PDF/JSON case summaries.
- **Frontend Tasks:**
  - Implement `AlertCentrePage`:
    - Searchable, sortable queue of review signals.
    - Detail modal showing sample size ($N$), observed rate, city base rate, rate ratio, and recommended human review action.
    - Filter and export to CSV.
  - Implement `InvestigationWorkbenchPage`:
    - Dual-pane layout: Interactive Leaflet map on left, contextual detail panel on right (weather conditions, nearest OSM roads, crash history in selected area).
- **Acceptance Criteria:**
  - Every alert shows its exact empirical basis. No synthetic emergency alarms.
  - Exported dossier contains complete provenance and query parameters.

---

### Milestone 5: Local Ollama & LangGraph Agent Architecture
- **Goal:** Integrate local LLM intelligence for semantic schema mapping and guided risk investigation with strict safety boundaries.
- **Dependencies:** Ollama running locally (`qwen2.5` or `llama3.1`), LangGraph, existing `src/urbanpulse/agents/`.
- **Backend Tasks:**
  - Build LangGraph state machine with 5 specialist roles (Orchestrator, Semantic Mapper, Quality Agent, Investigation Agent, Explainer).
  - Define Pydantic tool schemas: `inspect_dataset_schema`, `calculate_column_similarity`, `query_crash_statistics`, `explain_model_prediction`.
  - Implement fallback to deterministic rules when Ollama is offline.
  - Endpoints: `POST /api/assistant/chat` (SSE stream), `POST /api/agents/map-schema`.
- **Frontend Tasks:**
  - Implement collapsible `UrbanPulseAssistant` drawer accessible across all pages.
  - Render agent thinking steps, tool invocations, and grounded data citations.
  - Implement interactive schema mapping review in the Data Workspace.
- **Acceptance Criteria:**
  - Agent answers are strictly grounded in repository data and model outputs.
  - LLM cannot execute arbitrary code or shell commands.
  - Graceful degradation when Ollama daemon is stopped.

---

### Milestone 6: Network Studio & Scenario Simulation Engine
- **Goal:** Present urban road network attributes and simulated scenario configurations with documented assumptions.
- **Dependencies:** `data/raw/openstreetmap/chicago_road_network.graphml`, `reports/urbanpulse_dependency_edges.csv`.
- **Backend Tasks:**
  - Implement `GET /api/network/summary` returning graph node count, edge count, and density from GraphML.
  - Implement `GET /api/network/lineage` serving the 9 data dependency edges.
  - Implement `POST /api/network/simulate` calculating scenario impacts based on explicit, documented adjustment multipliers.
- **Frontend Tasks:**
  - Implement `NetworkScenarioPage`:
    - Interactive node-link data lineage diagram.
    - Road network metrics dashboard.
    - Scenario parameter sliders with explicit mathematical formulas and limitation callouts.
- **Acceptance Criteria:**
  - Assumptions for all scenario calculations are visible on-screen.
  - Lineage diagram correctly reflects source-to-model data relationships.

---

### Milestone 7: Final Verification, Parity Certification & Streamlit Retirement
- **Goal:** Complete end-to-end audit, ensure 100% functional parity with the Streamlit dashboard, and transition to React as primary interface.
- **Tasks:**
  - Run comprehensive test suites (Pytest backend tests + Playwright/Vitest frontend tests).
  - Verify all 9 functional areas in React match or exceed Streamlit capabilities.
  - Archive `urbanpulse_dashboard/` into `legacy/` or retain as a fallback.
  - Finalize user and developer documentation.
- **Acceptance Criteria:**
  - React application builds cleanly with 0 TypeScript errors and 0 lint warnings.
  - All tests pass.
  - User sign-off achieved.
