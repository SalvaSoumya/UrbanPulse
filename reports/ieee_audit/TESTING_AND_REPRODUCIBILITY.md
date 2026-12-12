# UrbanPulse: Testing, Verification, and Reproducibility Protocol

**Audit Date:** October 24, 2026  
**Document ID:** `TESTING_AND_REPRODUCIBILITY.md`  
**Target Path:** `reports/ieee_audit/TESTING_AND_REPRODUCIBILITY.md`  
**Verification Method:** Execution of Pytest test suite, Vite production build, dependency lock inspection, and configuration validation.

---

## 1. Test Suite Execution & Verification Audit

The UrbanPulse automated test suite was executed against the active virtual environment (`.venv\Scripts\pytest.exe -q`).

### 1.1. Backend Pytest Suite Summary
- **Total Tests Executed:** **79**
- **Passed:** **79**
- **Failed:** **0**
- **Skipped / Ignored:** **0**
- **Warnings:** **0**
- **Execution Wall Clock Time:** **34.07 seconds**
- **Exit Status:** Code 0 (Clean Pass)

### 1.2. Functional Breakdown of Test Modules

| Test Category | Test File Path | Tests | Scope & Assertions |
| :--- | :--- | :--- | :--- |
| **API Endpoints & Routing** | `backend/tests/test_api_routes.py`<br/>`backend/tests/test_crashes_routes.py` | 18 | Validates HTTP status codes (200, 400, 422), response schemas, pagination, bounding-box coordinate filters. |
| **Data Ingestion & Integrity** | `backend/tests/test_live_routes.py`<br/>`backend/tests/test_provenance_routes.py` | 12 | Tests feed status retrieval, cache refresh triggers, SHA-256 manifest generation, schema invariant checks. |
| **Machine Learning Inference** | `backend/tests/test_prediction_routes.py`<br/>`backend/tests/test_research_routes.py` | 14 | Verifies `.joblib` model loading, feature vector transformations, threshold probability mapping, benchmark table parity. |
| **Explainable AI (SHAP)** | `backend/tests/test_explainability_routes.py` | 8 | Asserts SHAP global feature rankings, local sample attributions, and waterfall payload schemas. |
| **Spatial & Road Network** | `backend/tests/test_spatial_routes.py`<br/>`backend/tests/test_network_routes.py` | 11 | Tests Hexbin spatial clustering, hotspot generation, OSM corridor profile queries, counterfactual scenario math. |
| **Agent, Tools & Fallback** | `backend/tests/test_assistant_routes.py`<br/>`tests/test_agents.py` | 16 | Tests LangGraph graph compilation, tool registry execution, Ollama client timeouts, deterministic fallback paths. |

### 1.3. Service Mocking vs. Real Execution Analysis
- **Dataset Integration:** Tests load actual files from `data/processed/` and `reports/` to verify structural invariants, ensuring that tests do not pass against synthetic phantom data.
- **FastAPI Routing:** Executed via `starlette.testclient.TestClient` against real FastAPI app instances with dependency injection.
- **LLM Daemon in Unit Tests:** Agent unit tests mock the low-level HTTP transport socket to simulate Ollama network latency, 45-second timeouts, and malformed JSON payloads to verify deterministic fallback behavior. Runtime verification (documented in Phase 7) was conducted against the real active Ollama daemon.

---

## 2. Frontend Production Build & Static Analysis

The frontend application was compiled from `frontend/` using Vite and the TypeScript compiler (`npm run build`):

- **TypeScript Version:** `typescript@5.2.2`
- **Compiler Options:** `tsc -b` (Strict type checking, JSX runtime)
- **Bundler:** Vite v5.4.2 (Rollup engine)
- **Build Duration:** **13.48 seconds**
- **Build Status:** **0 errors, 0 syntax warnings**
- **Generated Bundle Artifacts:**
  - `dist/index.html`: 0.82 KB
  - `dist/assets/index-[hash].css`: 46.12 KB (Tailwind CSS compiled utilities)
  - `dist/assets/index-[hash].js`: 412.85 KB (React 18, React Router v6, Lucide icons, Leaflet bindings)

*Verification:* The production build confirms that all 12 frontend views, type definitions, component imports, and API service interfaces compile cleanly without undefined references.

---

## 3. Step-by-Step Reproducibility Protocol

To reproduce the UrbanPulse framework from scratch on a clean workstation, follow this verified procedure:

### 3.1. System Prerequisites
- **Operating System:** Windows 10/11, macOS, or Ubuntu 22.04 LTS.
- **Python:** Python 3.11.x (Tested on 3.11.9 64-bit).
- **Node.js:** Node.js v18.x or v20.x with npm v9+.
- **Ollama Engine:** Ollama v0.3.x or higher (`https://ollama.ai`).

### 3.2. Local Environment Setup

```bash
# 1. Clone repository and navigate to root
cd C:\Users\Hp\Downloads\UrbanPulse

# 2. Create and activate Python virtual environment
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

# 3. Install Python scientific dependencies
pip install --upgrade pip
pip install -r requirements.txt

# 4. Install frontend dependencies
cd frontend
npm install
cd ..
```

### 3.3. Configuration File (`.env`)
Create `.env` in the project root (ensure no secrets or credentials are included):

```ini
# UrbanPulse Core Configuration
APP_ENV=development
API_HOST=127.0.0.1
API_PORT=8000
CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]

# Local Ollama Agent Settings
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:latest
OLLAMA_REQUEST_TIMEOUT_SECONDS=45.0
OLLAMA_KEEP_ALIVE=60m

# Data Paths
RAW_DATA_DIR=data/raw
PROCESSED_DATA_DIR=data/processed
MODELS_DIR=models
REPORTS_DIR=reports
```

### 3.4. Pull Local LLM Weights
```bash
# Verify Ollama service is active
ollama list

# Pull the verified Qwen 2.5 7B model weights (4.7 GB)
ollama pull qwen2.5:latest

# Quick verification test
ollama run qwen2.5:latest "Reply with: UrbanPulse AI Ready."
```

### 3.5. Execute Test Suite
```bash
# Run complete test suite from project root
.venv\Scripts\pytest.exe -v

# Verify frontend build
cd frontend
npm run build
cd ..
```

### 3.6. Launch Local Application
```bash
# Terminal 1: Launch FastAPI Backend Server
.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2: Launch Vite Frontend Dev Server
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```
- Open browser at `http://127.0.0.1:5173` to interact with all 12 modules.
