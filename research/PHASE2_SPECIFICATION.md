# UrbanPulse — Phase 2 Implementation Specification (Milestone 1)

**Project:** UrbanPulse: An Agent-Assisted Cross-Domain Explainable Urban Risk Analytics Framework  
**Document:** Deliverable G — Phase 2 Specification: Core Scaffolding, FastAPI Integration & City Overview  
**Date:** October 2026  
**Status:** Ready for Execution upon Phase 1 Approval

---

## 1. Objective & Scope of Phase 2

The objective of Phase 2 is to deliver **Milestone 1**: the foundational, verified end-to-end integration between a modern React frontend and the existing FastAPI backend, crowned by a fully functional, high-fidelity **City Overview** workspace.

### Key Tenets for Phase 2:
- **Reuse and Populate `frontend/`:** Transform the existing 0-byte directory scaffolding in `frontend/` into a fully functional Vite + React + TypeScript + Tailwind CSS application.
- **FastAPI Core Endpoints:** Build clean service layers in `backend/app/` serving real analytics from `data/processed/chicago_crashes_clean.csv` and live data from the Chicago Data Portal Socrata API.
- **Zero Mock Data in Core KPIs:** All metrics (total crashes, injury prevalence, coordinates completeness, time trends, artifact counts) will be computed from genuine project datasets and APIs.
- **Uncompromised Operational Safety:** `urbanpulse_dashboard/app.py` remains untouched and executable throughout Phase 2.

---

## 2. Backend Implementation Details (FastAPI)

### 2.1 Services & Routers to Implement

```
backend/app/
├── core/
│   └── config.py               # Settings (PROJECT_ROOT, CORS origins, cache TTL, Socrata URL)
├── schemas/
│   └── analytics_schema.py     # Pydantic models for Overview KPIs, time series, live feed
├── services/
│   ├── crash_service.py        # In-memory cached loading of processed crash records
│   └── live_feed_service.py    # Socrata query, in-memory cache, 24h change calculation
└── api/
    └── routes/
        ├── analytics.py        # GET /api/analytics/overview
        ├── ingestion.py        # GET /api/ingestion/live-feed
        └── health.py           # GET /api/health/artifacts
```

### 2.2 Endpoint Specifications

#### 1. `GET /api/analytics/overview`
- **Purpose:** Supplies summary KPIs and chronological distributions for the City Overview.
- **Query Parameters:**
  - `start_date` (optional, ISO string)
  - `end_date` (optional, ISO string)
  - `crash_type` (optional, string)
- **Response Schema (`OverviewAnalyticsResponse`):**
  ```json
  {
    "total_records": 50000,
    "injury_records_count": 9070,
    "injury_prevalence_pct": 18.14,
    "mappable_records_count": 49385,
    "mappable_pct": 98.77,
    "date_range": {
      "min_date": "2026-05-05",
      "max_date": "2026-10-09"
    },
    "time_series": [
      { "date": "2026-05-05", "count": 284 },
      { "date": "2026-05-06", "count": 312 }
    ],
    "crash_type_distribution": [
      { "type": "REAR END", "count": 11420 },
      { "type": "NO DAMAGE - UNATTENDED", "count": 8940 }
    ],
    "data_readiness": {
      "available_artifacts": 12,
      "missing_artifacts": 0,
      "total_tracked": 12
    }
  }
  ```

#### 2. `GET /api/ingestion/live-feed`
- **Purpose:** Retrieves the latest crash records from the official Chicago Data Portal API (`85ca-t3if.json`).
- **Behavior:**
  - Caches results for 60 seconds (`TTL=60s`).
  - Sets 15s timeout with explicit error handling.
  - Computes 24-hour delta comparison:
    - If $\Delta \ge +25\%$: Review signal warning.
    - If $\Delta \le -25\%$: Reporting delay notice.
    - Otherwise: Stable feed indicator.
  - Calculates age of newest source event. If $> 72$ hours, flags feed as delayed/stale.
- **Response Schema (`LiveFeedResponse`):**
  ```json
  {
    "status": "available",
    "fetched_at": "2026-10-23T20:15:00Z",
    "record_count": 5000,
    "latest_event_timestamp": "2026-10-22T14:30:00",
    "injury_rate_pct": 19.4,
    "age_hours": 30.5,
    "is_stale": false,
    "comparison_signal": {
      "last_24h_count": 240,
      "prev_24h_count": 210,
      "change_pct": 14.28,
      "message": "No large change signal under current comparison rule."
    },
    "recent_records": [ ... ]
  }
  ```

#### 3. `GET /api/health/artifacts`
- **Purpose:** Dynamic audit of 12 core project files (CSVs, JSON manifests, Joblib models, PNG plots).
- **Response:** Array of `{ "name": str, "path": str, "exists": bool, "size_kb": float, "description": str }`.

---

## 3. Frontend Implementation Details (React / Vite)

### 3.1 Dependencies to Install in `frontend/`
Using non-interactive `npm install`:
- Core: `react`, `react-dom` (v18)
- Dev / Build: `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`
- Styling: `tailwindcss`, `postcss`, `autoprefixer`
- Icons & Charts: `lucide-react`, `recharts`
- HTTP Client: `axios`

### 3.2 Visual Design Implementation (Design Tokens)
- **Palette:**
  - Sidebar: `#10243A` (Dark navy gradient: `linear-gradient(180deg, #10243A 0%, #142E45 100%)`)
  - Accent: `#0F766E` (Research teal) and `#14B8A6` (Cyan-teal hover)
  - Background: `#F8FAFC` (Slate-50)
  - Surface Cards: `#FFFFFF` with `border: 1px solid #E2E8F0` and `shadow-sm`
  - Warning Accent: `#B7791F` / `#FEF3C7`
  - Font Family: `'DM Sans', sans-serif` for body; `'Manrope', sans-serif` for numbers and headings.
- **Header:** Contains "UrbanPulse" logo badge, active study area ("Chicago, Illinois"), and live feed connection beacon.
- **Sidebar:** Left vertical navigation with Lucide icons for all 9 planned workspaces (with "City Overview" active, others displaying "Phase 2+" badges).

### 3.3 City Overview Workspace Components
1. **Hero Header:**
   - Title: "City risk, made understandable."
   - Subtitle: "A decision-support workspace for exploring recorded crash patterns, environmental context, model evidence, and review priorities."
   - Operational Disclaimer: "Research Prototype · Evidence-First Decision Support · Not an Emergency Dispatch System."
2. **Live Feed Card:**
   - Status badge (Live Connected / Stale / Offline).
   - Metrics: Fetched records, newest event timestamp, injury rate in fetched rows.
   - 24-hour comparative trend pill.
3. **Four Primary KPI Cards:**
   - Records in Current View (e.g., 50,000).
   - Injury-Related Records (e.g., 18.1%).
   - Mappable Records (e.g., 49,385 / 98.8%).
   - Available Data Sources (e.g., 12 / 12 tracked artifacts).
4. **Interactive Time Series Chart (Recharts):**
   - Toggle buttons for Daily, Weekly, and Monthly resampling.
   - Area chart with teal gradient fill (`#0F766E` line, `rgba(20, 184, 166, 0.1)` fill).
   - Hover tooltip showing formatted date and exact crash count.
5. **Data Readiness Donut Chart (Recharts):**
   - Visual distribution of available vs. missing project artifacts.
   - Tooltip detailing file existence.
6. **Decision Queue Preview:**
   - Top 5 rule-based review signals from `urbanpulse_rule_based_recommendations.csv`.
7. **Empty, Loading & Error States:**
   - Shimmer skeleton loaders during initial data retrieval.
   - Graceful alert banner if Socrata API times out, allowing historical analytics to render uninterrupted.

---

## 4. Verification & Acceptance Criteria for Milestone 1

1. **Build & Execution Verification:**
   - `npm run build` in `frontend/` succeeds with 0 errors.
   - Both servers launch cleanly:
     - FastAPI: `uvicorn backend.app.main:app --port 8000`
     - Vite: `npm run dev -- --port 5173`
2. **API Verification:**
   - `curl http://localhost:8000/api/analytics/overview` returns valid JSON with 50,000 records.
   - `curl http://localhost:8000/api/ingestion/live-feed` returns active Chicago Socrata data.
   - `curl http://localhost:8000/api/health/artifacts` confirms 12/12 available artifacts.
3. **Frontend Visual Verification:**
   - Browser subagent inspection verifies:
     - Navigation sidebar renders with navy background.
     - 4 KPI cards render real numbers with correct units.
     - Recharts time series renders interactive curves without SVG glitches.
     - Live feed beacon shows green when Socrata is reachable.
4. **Non-Regression:**
   - `pytest tests/` continues to pass 4/4 tests.
   - Streamlit dashboard starts and operates normally on port 8501.

---

## 5. Next Steps
Upon receiving user approval for Phase 1 deliverables, proceed immediately to execute Phase 2 / Milestone 1 as specified above.
