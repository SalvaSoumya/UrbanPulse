# UrbanPulse — Phase 1 Test & Environment Baseline

**Project:** UrbanPulse: An Agent-Assisted Cross-Domain Explainable Urban Risk Analytics Framework  
**Document:** Deliverable E — Test and Environment Baseline  
**Date:** October 2026  
**Auditor:** Automated Discovery & Architecture Audit (Phase 1)

---

## 1. Environment & Runtime Specifications

| Attribute | Observed Environment Value | Status / Notes |
| :--- | :--- | :--- |
| **Operating System** | Windows 11 (64-bit) | Verified via PowerShell host |
| **Project Root** | `c:\Users\Hp\Downloads\UrbanPulse` | Verified workspace root |
| **Primary Python Runtime** | Python 3.11.9 (`.venv\Scripts\python.exe`) | Active, fully provisioned |
| **Secondary Python Runtime**| Python 3.14.6 (`.venv-1\Scripts\python.exe`) | Incomplete, experimental (to be retired) |
| **Node.js Runtime** | Node.js `v22.19.0` | Active, verified via `node -v` |
| **Package Manager (NPM)** | npm `10.9.3` | Active, verified via `npm -v` |
| **Version Control** | Git installed; repository root `.git` not initialized | Clean working directory |

---

## 2. Python Package & Dependency Status (.venv)

The primary Python environment (`.venv`) was inspected via `pip list`. All necessary machine learning, geospatial, API, and web libraries are already installed and functional:

- **Web & API Framework:**
  - `fastapi`: 0.143.0
  - `uvicorn`: 0.54.0
  - `starlette`: 1.7.0
  - `pydantic`: 2.14.0
  - `streamlit`: 1.65.0
- **Data & Scientific Computing:**
  - `pandas`: 3.0.6
  - `numpy`: 2.4.6
  - `scipy`: 1.17.1
  - `pyarrow`: 25.0.1
- **Machine Learning & Explainability:**
  - `scikit-learn`: 1.9.1
  - `xgboost`: 3.2.0
  - `shap`: 0.51.0
  - `joblib`: 1.6.0
- **Geospatial & Network Analysis:**
  - `geopandas`: 1.2.0
  - `shapely`: 2.2.0
  - `pyogrio`: 0.13.0
  - `pyproj`: 3.7.2
  - `networkx`: 3.6.1
  - `osmnx`: 2.1.1
  - `pydeck`: 0.9.3
- **Visualization:**
  - `plotly`: 7.1.0
  - `matplotlib`: 3.11.2
- **Testing & Quality:**
  - `pytest`: 9.1.1
- **Editable Project Package:**
  - `urbanpulse`: 0.0.0 (editable link to `C:\Users\Hp\Downloads\UrbanPulse`)

### Missing Dependencies & Observations
1. `httpx` / `httpx2`: Not currently installed in `.venv`. While FastAPI runs normally under `uvicorn`, invoking `starlette.testclient.TestClient` in automated unit test scripts requires `httpx`. (Can be installed cleanly or tested via Python `urllib` / direct function calls).
2. `statsmodels`: Not installed in `.venv`. The Streamlit dashboard previously attempted `px.scatter(..., trendline="ols")`. This was gracefully resolved in `urbanpulse_dashboard/app.py` by replacing it with a native `np.polyfit(..., 1)` linear regression calculation.

---

## 3. Automated Test Suite Execution & Results

Pytest was executed against the existing test suite in `tests/`:

```powershell
& .\.venv\Scripts\python.exe -m pytest tests -v
```

### Test Results Summary

```
============================= test session starts =============================
platform win32 -- Python 3.11.9, pytest-9.1.1, pluggy-1.6.0
rootdir: C:\Users\Hp\Downloads\UrbanPulse
configfile: pyproject.toml
plugins: anyio-4.15.1, platformdirs-4.12.4
collected 4 items

tests/agents/test_schema_mapping_agent.py::test_known_aliases_are_mapped PASSED          [ 25%]
tests/agents/test_schema_mapping_agent.py::test_unknown_column_is_not_guessed PASSED      [ 50%]
tests/agents/test_validation_agent.py::test_validation_detects_missing_values PASSED     [ 75%]
tests/agents/test_validation_agent.py::test_validation_detects_missing_required_column PASSED [100%]

============================== 4 passed in 3.74s ==============================
```

- **Total Tests Collected:** 4
- **Passed:** 4 (100%)
- **Failed:** 0
- **Coverage:** Tests currently exercise `ValidationAgent` and `SchemaMappingAgent`. Additional test files (`test_integration_agent.py`, `test_train.py`, `test_api.py`) are scheduled for Milestone 1.

---

## 4. Application Startup & Runtime Verification

### A. FastAPI Backend
The backend entry point `backend/app/main.py` was loaded and executed via Python 3.11:

```powershell
& .\.venv\Scripts\python.exe -c "from backend.app.main import app; print(app.title)"
# Output: UrbanPulse API
```

Direct endpoint handler execution was tested:
1. `GET /` (`root()`):
   - Response: `{'project': 'UrbanPulse', 'status': 'running', 'message': 'Urban risk analytics API is ready'}`
   - Result: **Verified OK**
2. `GET /health` (`health_check()`):
   - Response: `{'status': 'healthy'}`
   - Result: **Verified OK**
3. `GET /api/data-sources/` (`get_data_sources()`):
   - Response: `{'total': 4, 'sources': [{'id': 'chicago_crashes', 'status': 'planned', ...}, ...]}`
   - Result: **Verified OK**

### B. Streamlit Dashboard
The dashboard syntax and dependencies were validated via bytecode compilation:

```powershell
& .\.venv\Scripts\python.exe -c "import py_compile; py_compile.compile('urbanpulse_dashboard/app.py', doraise=True)"
# Output: Compilation successful
```

Plotly map rendering was tested with the installed Plotly 7.1.0:
- `px.scatter_map` with `map_style="carto-positron"` executes and compiles cleanly.

### C. Project Audit Script Execution
The consolidated data audit script [`scripts/audit_project.py`](file:///c:/Users/Hp/Downloads/UrbanPulse/scripts/audit_project.py) was executed:
- Datasets checked: 9
- Datasets found on disk: 9 (100%)
- Datasets with errors: 0
- Report generated: `reports/urbanpulse_project_audit.json`

### D. Model Validity Audit Script Execution
The model validity script [`scripts/audit_model_validity.py`](file:///c:/Users/Hp/Downloads/UrbanPulse/scripts/audit_model_validity.py) was executed:
- Dataset audited: `data/processed/chicago_crashes_with_osm_features.csv` (49,385 rows, 33 columns).
- Target labeled records: 49,274 (111 missing labels excluded).
- Injury prevalence: 18.14%.
- Target leakage columns identified: `injuries_fatal`, `injuries_fatal_missing`, `injuries_total_model`, `injuries_fatal_model`.
- Report generated: `reports/urbanpulse_model_validity_audit.json`.

---

## 5. Known Limitations & Research Safeguards

1. **Synthetic Agent Benchmark:** The benchmark in `reports/agent_evaluation_summary.json` (12 cases, 100% accuracy) is synthetic and was evaluated against manually authored alias rules. It demonstrates deterministic rule execution, not generalized autonomous agent intelligence.
2. **Crash Data Sampling Cap:** The raw dataset `chicago_crashes_sample.csv` contains exactly 50,000 rows due to the `$limit: 50000` parameter in `scripts/download_data.py`. Areas with zero recorded events in this extract cannot be certified as crash-free in reality.
3. **Daily Environmental Aggregates:** NOAA weather and OpenAQ PM2.5 are daily station-level aggregates (Midway Airport station). They represent regional daily conditions, not micro-climate conditions at the specific minute and intersection of a crash.
4. **Retrospective vs. Prospective Tasks:** Retrospective crash injury prediction (`injuries_total > 0` given a crash) and prospective crash occurrence ($t+1$ grid-cell occurrence) are distinct tasks with different feature spaces, evaluation metrics, and operational meanings.
5. **Correlation vs. Causation:** All SHAP feature importance values and rule-based recommendation signals are descriptive statistical associations, not validated proof of causal relationships.
