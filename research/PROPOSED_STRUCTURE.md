# UrbanPulse — Proposed System File Structure & Migration Taxonomy

**Project:** UrbanPulse: An Agent-Assisted Cross-Domain Explainable Urban Risk Analytics Framework  
**Document:** Deliverable F — Proposed File Structure  
**Date:** October 2026  
**Phase:** Phase 1 — Architecture Audit & Safe Migration Plan

---

## 1. Structural Migration Strategy & Categorization

To ensure safe pair-programming and zero loss of research assets, every file and directory across UrbanPulse is categorized into one of four migration buckets:

1. **PRESERVE (Immutable / Authoritative):** Working datasets, trained model weights, evaluation reports, Jupyter notebooks, baseline Python modules, and provenance manifests. These must never be overwritten, moved, or deleted.
2. **MODIFY (In-place Evolution):** Existing configuration, backend routing, and package manifests that require expansion to serve the React application and structured endpoints.
3. **NEW (To Be Created):** React frontend application files, TypeScript types, API client services, FastAPI service handlers, and LangGraph agent tool contracts.
4. **RETIRE AFTER PARITY (Legacy Fallbacks):** Temporary virtual environments (`.venv-1`), empty placeholder stubs, and the Streamlit dashboard (`urbanpulse_dashboard/app.py`). These will remain intact until all 9 functional areas are certified in React.

---

## 2. Comprehensive File Taxonomy

```
UrbanPulse/
│
├── [MODIFY] pyproject.toml                     # Configure dependencies (FastAPI, uvicorn, pydantic, scikit-learn, shap)
├── [MODIFY] .env.example                       # Document NOAA_TOKEN, SOCRATA_APP_TOKEN, OLLAMA_HOST
├── [PRESERVE] .env                             # Active credentials (never expose or overwrite)
├── [PRESERVE] .gitignore                       # Repository git ignore rules
├── [MODIFY] Dockerfile.backend                 # Containerize FastAPI backend for production
├── [MODIFY] docker-compose.yml                 # Multi-container orchestration (Backend + React Frontend)
├── [MODIFY] Makefile                           # Unified dev commands (dev, test, lint, build)
├── [MODIFY] README.md                          # Full architectural documentation, setup guides, and research scope
│
├── backend/                                    # FASTAPI SERVICE LAYER
│   └── app/
│       ├── [MODIFY] main.py                    # Mount API routers, configure CORS, middleware, lifecycle events
│       ├── api/
│       │   ├── [MODIFY] router.py              # Central aggregator router mounting all sub-routes
│       │   └── routes/
│       │       ├── [MODIFY] data_sources.py    # Serve real dataset metadata from manifests
│       │       ├── [NEW] analytics.py          # City Overview metrics, KPIs, time series aggregations
│       │       ├── [NEW] spatial.py            # Bounding box queries, clustered points, road features
│       │       ├── [NEW] predictions.py        # Serve injury predictions from models/*.joblib
│       │       ├── [NEW] explainability.py     # Serve global & local SHAP feature attributions
│       │       ├── [NEW] alerts.py             # Rule-based recommendations & empirical evidence
│       │       ├── [NEW] ingestion.py          # Live Chicago Socrata feed & background polling status
│       │       ├── [NEW] data_quality.py       # Dataset profiling, missingness checks, upload handler
│       │       ├── [NEW] agents.py             # Schema mapping, validation, and Ollama agent endpoints
│       │       └── [NEW] network.py            # GraphML road network summary & lineage edges
│       ├── core/
│       │   ├── [NEW] config.py                 # Pydantic Settings (paths, timeouts, API tokens, Ollama host)
│       │   ├── [NEW] exceptions.py             # Global exception handlers & structured HTTP responses
│       │   └── [NEW] logging.py                # Structured JSON logging for API and agent traces
│       ├── schemas/
│       │   ├── [NEW] analytics_schema.py       # Pydantic schemas for overview KPIs, time trends, distributions
│       │   ├── [NEW] spatial_schema.py         # GeoJSON and point-cluster query/response models
│       │   ├── [NEW] prediction_schema.py      # Input features, probability output, and risk classification
│       │   ├── [NEW] explainability_schema.py  # SHAP waterfall contributions, global importance rankings
│       │   ├── [NEW] alert_schema.py           # Alert signals, sample sizes, rate ratios, confidence intervals
│       │   └── [NEW] agent_schema.py           # Schema mapping requests, column pairs, agent tool schemas
│       └── services/
│           ├── [NEW] crash_service.py          # Load, filter, and cache clean and spatial crash datasets
│           ├── [NEW] prediction_service.py     # Loads .joblib Pipeline, runs inference with threshold=0.47
│           ├── [NEW] explainability_service.py # Precomputes and serves SHAP values
│           ├── [NEW] alert_service.py          # Evaluates empirical risk rules against active crash records
│           ├── [NEW] live_ingestion_service.py # Background worker polling Chicago API with 60s cache
│           └── [NEW] quality_service.py        # In-memory profiling of user uploads (max 20MB)
│
├── frontend/                                   # REACT / VITE / TYPESCRIPT APPLICATION
│   ├── [MODIFY] package.json                   # Dependencies: react 18, vite, typescript, tailwindcss, lucide-react, recharts, leaflet, react-leaflet
│   ├── [MODIFY] vite.config.ts                 # Dev server proxying /api to http://localhost:8000
│   ├── [MODIFY] tsconfig.json                  # Strict TypeScript configuration
│   ├── [NEW] tailwind.config.js                # Custom palette: navy #10243A, teal #0F766E, cyan #14B8A6, slate
│   ├── [NEW] index.html                        # Application entry HTML with Google Fonts DM Sans & Manrope
│   └── src/
│       ├── [NEW] main.tsx                      # React root rendering App with Providers
│       ├── app/
│       │   ├── [NEW] App.tsx                   # Main layout container and route switch
│       │   ├── [NEW] providers.tsx             # Context providers (QueryClient, Theme, Toast)
│       │   └── [NEW] router.tsx                # Client-side router across the 8 workspaces
│       ├── layouts/
│       │   ├── [NEW] AppLayout.tsx             # Responsive layout with Sidebar and Header
│       │   ├── [NEW] Sidebar.tsx               # Navy sidebar with navigation icons and study area badge
│       │   └── [NEW] Header.tsx                # Status banner, live feed beacon, and Assistant toggle
│       ├── pages/
│       │   ├── [NEW] CityOverviewPage.tsx      # Overview KPIs, live feed card, time series, readiness donut
│       │   ├── [NEW] GeographicExplorerPage.tsx# React Leaflet map, crash type filters, density cluster
│       │   ├── [NEW] PredictionLabPage.tsx     # Scenario evaluator, threshold classification, future-crash pilot
│       │   ├── [NEW] CrossDomainPage.tsx       # Cross-domain scatter plot, NumPy linear trendline, missingness
│       │   ├── [NEW] ExplainabilityPage.tsx    # SHAP global bar chart, summary plot, local waterfall breakdown
│       │   ├── [NEW] AlertCentrePage.tsx       # Searchable rule-based review signals with CSV download
│       │   ├── [NEW] InvestigationPage.tsx     # Bounding-box drilldown with local weather & road context
│       │   ├── [NEW] NetworkStudioPage.tsx     # Lineage diagram, GraphML network stats, scenario sliders
│       │   ├── [NEW] DataWorkspacePage.tsx     # File uploader, schema profiler, provenance registration
│       │   └── [NEW] SystemHealthPage.tsx      # Artifact scanner, validity audit report, research limitations
│       ├── components/
│       │   ├── common/                         # KPI cards, section headers, warning banners, loading spinners
│       │   ├── charts/                         # Recharts time series, horizontal bars, scatter plots, donuts
│       │   ├── maps/                           # React Leaflet map container, custom marker pins, popups
│       │   └── assistant/                      # UrbanPulse Assistant drawer, message list, tool step trace
│       ├── services/                           # Axios/fetch typed API client modules
│       │   ├── [NEW] apiClient.ts              # Base HTTP client with baseURL and error interceptors
│       │   ├── [NEW] analyticsApi.ts           # Overview and cross-domain endpoints
│       │   ├── [NEW] predictionApi.ts          # Inference and explainability endpoints
│       │   ├── [NEW] spatialApi.ts             # Map points and bounding-box queries
│       │   └── [NEW] agentsApi.ts              # Schema mapping and assistant streaming endpoints
│       └── types/                              # Shared TypeScript interfaces
│           ├── [NEW] analytics.types.ts
│           ├── [NEW] prediction.types.ts
│           └── [NEW] alerts.types.ts
│
├── src/urbanpulse/                             # PYTHON SCIENTIFIC & AGENT CORE
│   ├── [PRESERVE] agents/validation_agent.py   # Deterministic dataset validation
│   ├── [PRESERVE] agents/schema_mapping_agent.py # Deterministic alias-based mapping
│   ├── [PRESERVE] agents/integration_agent.py  # Validation + mapping pipeline
│   ├── [NEW] agents/semantic_mapper.py         # Embeddings + Ollama LLM schema matching
│   ├── [NEW] agents/langgraph_orchestrator.py  # LangGraph state machine & tool dispatcher
│   ├── [PRESERVE] features/engineering.py      # Feature cleaning & timestamp parsing
│   ├── [PRESERVE] models/train.py              # Chronological train/validation/test pipeline
│   ├── [PRESERVE] models/evaluate.py           # Majority-class DummyClassifier baseline
│   ├── [PRESERVE] models/baselines.py          # Target feasibility inspector
│   ├── [PRESERVE] monitoring/provenance.py     # SHA256 file hashing & manifest writer
│   └── [PRESERVE] validation/quality_checks.py # Comprehensive data quality metrics
│
├── data/                                       # PRESERVED RESEARCH DATASETS
│   ├── [PRESERVE] raw/                         # Raw downloads (crashes 50k, weather 152d, PM2.5 153d, GraphML)
│   ├── [PRESERVE] manifests/                   # Provenance manifests (chicago_crashes_manifest.json)
│   ├── [PRESERVE] interim/                     # Mapped datasets and interim quality reports
│   └── [PRESERVE] processed/                   # Cleaned, spatial-ready, weather/PM2.5/OSM enriched CSVs
│
├── models/                                     # PRESERVED SERIALIZED MODELS
│   └── [PRESERVE] urbanpulse_rf_expanded_crash_osm.joblib # Authoritative 373MB fitted Random Forest Pipeline
│
├── experiments/                                # PRESERVED EXPERIMENT ARTIFACTS
│   ├── [PRESERVE] agent_evaluation/            # Schema mapping benchmark & coverage CSVs
│   ├── [PRESERVE] agent_vs_conventional/       # Mapping comparison scripts & results
│   └── [PRESERVE] evaluation/                  # 8 model comparison CSVs
│
├── reports/                                    # PRESERVED RESEARCH REPORTS & FIGURES
│   ├── [PRESERVE] final_model_comparison.csv
│   ├── [PRESERVE] shap_*.csv / shap_*.png
│   ├── [PRESERVE] urbanpulse_rule_based_recommendations.csv
│   ├── [PRESERVE] urbanpulse_dependency_edges.csv / *.png
│   ├── [PRESERVE] urbanpulse_model_validity_audit.json
│   ├── [PRESERVE] agent_evaluation_summary.json
│   └── [PRESERVE] future_crash_validation/     # Future-crash pilot report and tables
│
├── notebooks/                                  # PRESERVED JUPYTER RESEARCH NOTEBOOKS
│   └── [PRESERVE] *.ipynb                      # Original exploratory and modeling notebooks
│
├── tests/                                      # AUTOMATED TESTING SUITE
│   ├── [PRESERVE] agents/test_*.py             # Unit tests for Validation and SchemaMapping agents
│   ├── [NEW] integration/test_api_endpoints.py # Integration tests for FastAPI endpoints
│   ├── [NEW] models/test_model_inference.py    # Regression tests verifying joblib pipeline outputs
│   └── [NEW] agents/test_semantic_mapper.py    # Unit tests for LLM/embedding fallback logic
│
└── [RETIRE AFTER PARITY] urbanpulse_dashboard/ # EXISTING STREAMLIT DASHBOARD
    ├── [RETAIN INTACT] app.py                  # Preserved as running operational fallback during Phase 2
    └── [RETAIN INTACT] requirements.txt        # Preserved dependencies
```
