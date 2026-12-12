# UrbanPulse — Target System Architecture & Design Specification

**Project:** UrbanPulse: An Agent-Assisted Cross-Domain Explainable Urban Risk Analytics Framework  
**Document:** Deliverable C — Target Architecture  
**Date:** October 2026  
**Audience:** Research Team, Software Engineers, Urban Data Specialists

---

## 1. Architectural Principles & Vision

UrbanPulse evolves from an exploratory Streamlit prototype into an enterprise-grade, reproducible research and decision-support application. The system decouples presentation from analytical computation, enforces strict data governance, preserves established scientific baselines, and introduces bounded, auditable AI agents.

### Core Architectural Tenets
1. **Unidirectional Data Flow:**  
   `React Frontend (Vite/TS/Tailwind)` ──► `FastAPI REST Layer` ──► `Python Domain Services` ──► `Data Stores, Trained Models, & Guardrailed Agents`.
2. **Preservation of Scientific Baselines:**  
   Existing scikit-learn models (`urbanpulse_rf_expanded_crash_osm.joblib`), evaluation matrices (`final_model_comparison.csv`), and future-crash pilot outputs remain authoritative. Machine-learning predictions and SHAP explainability are served via dedicated endpoints without silent retraining or target blending.
3. **Strict Target Separation:**  
   - **Retrospective Injury Risk:** Predicts probability of injury conditional on a recorded crash ($P(\text{Injury} \mid \text{Crash})$).
   - **Prospective Crash Occurrence:** Predicts probability of recorded crash occurrence in a spatial grid-cell on day $t+1$ ($P(\text{Crash}_{t+1} \mid \text{History}_t)$).  
   These targets must never be merged into a single score or ensemble vote.
4. **Local & Guardrailed AI:**  
   Local LLMs (via Ollama) orchestrated with LangGraph are strictly restricted to bounded, validated tools with typed Pydantic arguments. Unrestricted shell access, arbitrary filesystem writes, and unvalidated SQL execution are strictly prohibited.
5. **Asynchronous Ingestion & Persistence:**  
   Live data acquisition (e.g., Chicago Socrata, NOAA, OpenAQ) runs via scheduled background tasks rather than ad-hoc frontend request triggers. Source freshness, ingestion logs, and validation outcomes are persisted to SQLite/PostgreSQL.

---

## 2. High-Level System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       REACT FRONTEND (Vite + TypeScript)                    │
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │City Overview │  │Geo Explorer  │  │Prediction Lab│  │Cross-Domain Lab │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └─────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │Alert Centre  │  │Investigation │  │Scenario Lab  │  │System Health    │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └─────────────────┘  │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │           UrbanPulse Assistant UI (Ollama + Tool Feedback)            │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ HTTP / JSON (REST + SSE)
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         FASTAPI BACKEND APPLICATION                         │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ API Routers: /analytics, /data-sources, /predictions, /alerts,        │  │
│  │              /explainability, /agents, /assistant, /health            │  │
│  └───────────────────────────────────┬───────────────────────────────────┘  │
│                                      │                                      │
│  ┌───────────────────────────────────┴───────────────────────────────────┐  │
│  │                         APPLICATION CORE & SERVICES                   │  │
│  │  • CrashAnalyticsService       • PredictionService (scikit-learn/SHAP)│  │
│  │  • DataIntegrationService      • AlertRuleEngine                      │  │
│  │  • BackgroundIngestionWorker   • Audit & ProvenanceService            │  │
│  └───────────────────────────────────┬───────────────────────────────────┘  │
└──────────────────────────────────────┼──────────────────────────────────────┘
                                       │
            ┌──────────────────────────┴──────────────────────────┐
            ▼                                                     ▼
┌──────────────────────────────┐              ┌──────────────────────────────┐
│     AI & AGENT WORKFLOWS     │              │    DATA & ARTIFACT STORES    │
│  (LangGraph + Local Ollama)  │              │                              │
│  • Orchestrator Agent        │              │  • SQLite/DuckDB (Metadata,  │
│  • Semantic Schema Mapper    │              │    Ingestion logs, Alerts)   │
│  • Data Quality Agent        │              │  • Processed Parquet / CSV   │
│  • Risk Investigation Agent  │              │  • Serialized Models (.joblib│
│  • Evidence & Explainer      │              │  • Evaluation Reports & JSON │
│                              │              │  • GraphML Network Graphs    │
│  [Approved Tool Calling Only]│              │                              │
└──────────────────────────────┘              └──────────────────────────────┘
```

---

## 3. Specialist Agent Architecture & Orchestration

The framework replaces purely static, hardcoded alias matching with an auditable multi-agent system built on **LangGraph** and backed by a local Ollama runtime (e.g. `qwen2.5:14b` or `llama3.1:8b`).

```
                    ┌─────────────────────────┐
                    │   ORCHESTRATOR AGENT    │
                    │   (Intent & Plan State) │
                    └────────────┬────────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         ▼                       ▼                       ▼
┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│ SEMANTIC SCHEMA  │    │   DATA QUALITY   │    │RISK INVESTIGATION│
│ MAPPING AGENT    │    │      AGENT       │    │      AGENT       │
├──────────────────┤    ├──────────────────┤    ├──────────────────┤
│• Embeddings + LLM│    │• Missingness     │    │• Anomaly alerts  │
│• Canonical schema│    │• Coordinate bbox │    │• Local exposure  │
│• Human override  │    │• Target leakage  │    │• Spatial context │
└──────────────────┘    └──────────────────┘    └──────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 ▼
                    ┌─────────────────────────┐
                    │  EVIDENCE & EXPLANATION │
                    │          AGENT          │
                    ├─────────────────────────┤
                    │• SHAP interpretation    │
                    │• Provenance attribution │
                    │• Causal disclaimer check│
                    └─────────────────────────┘
```

### Specialist Agent Responsibilities & Tool Contracts

#### 1. Orchestrator Agent
- **Role:** Coordinates multi-step queries, decomposes complex user research questions, and maintains conversation state across sessions.
- **Allowed Tools:** Tool dispatchers for subordinate agents, query parser, report compiler.
- **Safety Boundary:** Cannot execute raw code or bypass specialized agent input validators.

#### 2. Semantic Integration & Schema Mapping Agent
- **Role:** Maps uploaded, heterogeneously named tabular datasets to the UrbanPulse canonical schema.
- **Mechanism:**
  - Stage 1: Deterministic alias lookup (reusing [`src/urbanpulse/agents/schema_mapping_agent.py`](file:///c:/Users/Hp/Downloads/UrbanPulse/src/urbanpulse/agents/schema_mapping_agent.py)).
  - Stage 2: Dense semantic embeddings cosine similarity (`sentence-transformers` or Ollama embeddings).
  - Stage 3: Constrained LLM reasoning with typed Pydantic output (`source_column`, `canonical_column`, `confidence`, `justification`).
  - Stage 4: User confirmation in the Data Workspace for mappings with confidence < 0.90.
- **Allowed Tools:** `inspect_column_types`, `sample_column_values`, `lookup_canonical_schema`.

#### 3. Data Quality & Governance Agent
- **Role:** Profiles datasets, flags target leakage risks, validates coordinates, and generates SHA256 provenance records.
- **Mechanism:** Reuses [`src/urbanpulse/validation/quality_checks.py`](file:///c:/Users/Hp/Downloads/UrbanPulse/src/urbanpulse/validation/quality_checks.py) and [`src/urbanpulse/monitoring/provenance.py`](file:///c:/Users/Hp/Downloads/UrbanPulse/src/urbanpulse/monitoring/provenance.py).
- **Safety Rule:** Detects post-event columns (`injuries_fatal`, `injuries_total_model`) and blocks them from feature matrices.

#### 4. Risk Investigation Agent
- **Role:** Examines user-selected spatial zones, time horizons, or alert anomalies; extracts relevant contextual records (weather, road geometry, crash density).
- **Allowed Tools:** `query_crashes_by_bbox`, `get_weather_for_window`, `get_road_attributes_for_location`.

#### 5. Evidence & Explanation Agent
- **Role:** Explains model predictions and rule-based recommendations using SHAP local values and historical baselines.
- **Mandatory Policy:** Appends causal disclaimers to every response (correlations $\neq$ causality).

---

## 4. Eight Core Functional Workspaces

### Workspace A: Data Workspace & Ingestion Center
- **Capabilities:** Upload CSV/JSON extracts, execute in-memory profiling, view automated schema mapping suggestions, confirm canonical alignments, and register immutable provenance manifests.
- **Backend Services:** `POST /api/data/upload`, `POST /api/data/map-schema`, `POST /api/data/register`.

### Workspace B: Live Data Integration Centre
- **Capabilities:** Asynchronous background polling of Chicago Data Portal Socrata API, NOAA CDO v2, and OpenAQ.
- **Features:** Freshness gauges, ingestion logs, failure alerts, and publication latency tracking (distinguishing fresh from delayed data).
- **Backend Services:** `GET /api/ingestion/status`, `POST /api/ingestion/poll`.

### Workspace C: Evidence-Based Alert Centre
- **Capabilities:** Generates risk signals from explicit, audited analytical rules (e.g., Pedestrian injury rate ratio = 4.78x, Head-on collision ratio = 2.48x).
- **Auditability:** Every alert presents sample size ($N$), base rate, observed rate, rate ratio, confidence interval, and exploratory caveat.
- **Backend Services:** `GET /api/alerts/`, `POST /api/alerts/{id}/acknowledge`.

### Workspace D: Investigation Workbench
- **Capabilities:** Interactive geographic and temporal inspection of identified hotspots. Users select spatial bounding boxes, inspect weather matches, view nearest OSM road segments, and export review dossiers.
- **Backend Services:** `GET /api/investigation/query`, `POST /api/investigation/export-dossier`.

### Workspace E: Prediction & Explainability Lab
- **Capabilities:**
  - Retrospective Injury Model: Interactively evaluates crash scenarios using `urbanpulse_rf_expanded_crash_osm.joblib` (threshold 0.47). Generates local waterfall plots and displays global SHAP values.
  - Prospective Crash Pilot: Visualizes temporal split benchmarks and grid-cell occurrence metrics without conflating them with injury probabilities.
- **Backend Services:** `POST /api/predictions/injury`, `GET /api/explainability/global`, `POST /api/explainability/local`.

### Workspace F: Cross-Domain Correlation Explorer
- **Capabilities:** Interactive exploration of multi-domain variables (crashes, weather, PM2.5, road network). Scatter plots, distribution overlays, and linear trendlines computed via NumPy polyfit.
- **Backend Services:** `GET /api/analytics/cross-domain-data`.

### Workspace G: Network & Scenario Studio
- **Capabilities:** GraphML road network inspection and explicit data-lineage exploration. Explicitly separates data-dependency lineage from dynamic physical traffic simulations.
- **Backend Services:** `GET /api/network/graph-summary`, `GET /api/network/lineage-edges`.

### Workspace H: Provenance & System Health
- **Capabilities:** Tracks the status, hash, and row counts of all 12 core artifacts; displays test execution summaries and model validity audits.
- **Backend Services:** `GET /api/health/system-audit`, `GET /api/health/provenance-matrix`.

---

## 5. UI Design Direction & Component Hierarchy

- **Color Palette:**
  - Workspace Background: `#F8FAFC` (Clean slate white/gray)
  - Sidebar / Header: `#10243A` (Deep nautical navy)
  - Primary Accent: `#0F766E` (Subdued research teal)
  - Interactive Accent: `#14B8A6` (Vibrant cyan/teal)
  - Caution / Warning: `#B7791F` (Dark amber)
  - Danger / Critical: `#BE123C` (Crimson rose)
  - Surface Cards: `#FFFFFF` with `border: 1px solid #E2E8F0`, subtle shadow `0 1px 3px rgba(0,0,0,0.05)`.
- **Typography:** DM Sans / Inter for readable body text; Manrope for bold metrics and headers.
- **Component Libraries:**
  - UI Foundations: Tailwind CSS with Lucide React icons.
  - Interactive Maps: React Leaflet with OpenStreetMap / Carto Positron tiles.
  - Charts: Recharts (responsive, accessible, SVG-based).
