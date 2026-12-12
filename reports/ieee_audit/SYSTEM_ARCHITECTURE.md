# UrbanPulse: System Architecture and Data Flow Audit

**Audit Date:** October 24, 2026  
**Document ID:** `SYSTEM_ARCHITECTURE.md`  
**Target Path:** `reports/ieee_audit/SYSTEM_ARCHITECTURE.md`  
**Verification Method:** Static code inspection, schema validation, network traffic trace, and runtime integration tests.

---

## 1. System Architecture Overview

UrbanPulse is architected as an **evidence-grounded, multi-modal urban intelligence system**. It couples high-performance spatial-tabular analytics with a local, private Large Language Model (LLM) orchestration engine. The framework is strictly separated into three primary tiers:

1. **Client Presentation Tier (React 18 + Vite + TypeScript):** A single-page application (SPA) styled with Tailwind CSS, utilizing React Router v6 for view navigation, Leaflet/Hexbin mapping for spatial visualization, and Axios/Fetch API clients with a 65-second resilience window for conversational queries.
2. **REST API & Core Analytics Tier (FastAPI + Pydantic v2):** An asynchronous Python backend providing 12 modular route controllers. The backend encapsulates data ingestion, spatial indexing (KDTree), Scikit-learn inference pipelines, SHAP interpretation loaders, and scenario simulation engines.
3. **Agentic Orchestration Tier (LangGraph + Ollama `qwen2.5:latest`):** A 6-node state graph implementing an agentic reasoning loop. The agent classifies intent, executes verified domain tools, synthesizes factual responses, and enforces deterministic fallback mechanisms upon timeouts or parsing faults.

---

## 2. Mermaid System Architecture Diagram

```mermaid
graph TD
    subgraph "Frontend Client (React 18 + Vite + TypeScript)"
        UI[User Interface & Dashboard Views]
        ClientRouter[React Router v6]
        APIClient[Axios / Fetch API Client - 65s Timeout]
        MapLayer[Leaflet & Hexbin Spatial Visualizer]
        ProvenanceUI[Evidence & Provenance Badges]
        UI --> ClientRouter
        ClientRouter --> APIClient
        ClientRouter --> MapLayer
        ClientRouter --> ProvenanceUI
    end

    subgraph "API Gateway (FastAPI - Port 8000)"
        ViteProxy[Vite Dev Proxy: /api -> :8000]
        CORS[CORS & Middleware Handlers]
        Router[FastAPI Route Controllers]
        ViteProxy --> CORS
        APIClient --> ViteProxy
        CORS --> Router
    end

    subgraph "Backend Services & Business Logic"
        CrashSvc[Crash & KPI Service]
        SpatialSvc[Spatial Hexbin & Hotspot Service]
        StudioSvc[Cross-Domain Join & Alignment Service]
        ModelSvc[Prediction & RF Inference Service]
        XAISvc[SHAP Explainability Service]
        NetworkSvc[OSM Corridor & Scenario Service]
        AlertSvc[Threshold Alert Engine]
        ProvSvc[Data Lineage & Hash Integrity Service]
        AssistSvc[Assistant Service Facade]

        Router --> CrashSvc
        Router --> SpatialSvc
        Router --> StudioSvc
        Router --> ModelSvc
        Router --> XAISvc
        Router --> NetworkSvc
        Router --> AlertSvc
        Router --> ProvSvc
        Router --> AssistSvc
    end

    subgraph "Agentic Reasoning Tier (LangGraph State Graph)"
        LG_Init[Init Node: Parse & Warmup]
        LG_Classify[Classify Intent Node]
        LG_ToolDecide{Tool Required?}
        LG_ExecTool[Execute Domain Tool Node]
        LG_GenAns[Generate Grounded Answer Node]
        LG_Validate[Validate Factuality & Citations Node]
        LG_Fallback[Deterministic Fallback Node]

        AssistSvc --> LG_Init
        LG_Init --> LG_Classify
        LG_Classify --> LG_ToolDecide
        LG_ToolDecide -- Yes --> LG_ExecTool
        LG_ToolDecide -- No --> LG_GenAns
        LG_ExecTool --> LG_GenAns
        LG_GenAns --> LG_Validate
        LG_Validate -- Verified --> AssistSvc
        LG_Validate -- Failure / Timeout --> LG_Fallback
        LG_Fallback --> AssistSvc
    end

    subgraph "Local LLM Daemon & Tool Registry"
        Ollama[Local Ollama Daemon: http://127.0.0.1:11434]
        ModelWeight[qwen2.5:latest - 4.7 GB Q4_K_M]
        ToolRegistry[8 Grounded Python Domain Tools]

        LG_GenAns <-->|HTTP POST /api/generate - 45s Timeout| Ollama
        Ollama --- ModelWeight
        LG_ExecTool <--> ToolRegistry
    end

    subgraph "Data Storage & Pre-Trained Artifacts"
        RawData[(Raw Snapshots: Crashes, NOAA, OpenAQ, OSM GraphML)]
        ProcData[(Processed Clean CSVs & Spatial Indexes)]
        MLArtifacts[(models/urbanpulse_rf_expanded_crash_osm.joblib)]
        SHAPArtifacts[(reports/shap_*.csv & figures/)]

        CrashSvc --- ProcData
        SpatialSvc --- ProcData
        StudioSvc --- RawData
        ModelSvc --- MLArtifacts
        XAISvc --- SHAPArtifacts
        NetworkSvc --- RawData
        ToolRegistry --- ProcData
        ToolRegistry --- MLArtifacts
    end
```

---

## 3. Data Flow Diagram

```mermaid
flowchart LR
    subgraph Ingestion
        A1[Chicago Data Portal] -->|Sample Extract| D1[chicago_crashes_sample.csv]
        A2[NOAA CDO / Midway] -->|Daily Extraction| D2[chicago_midway_daily_weather.csv]
        A3[OpenAQ API] -->|Daily Extract| D3[chicago_pm25_daily.csv]
        A4[OpenStreetMap Overpass] -->|OSMnx Ingestion| D4[chicago_road_network.graphml]
    end

    subgraph Processing & Spatial Join
        D1 --> P1[Spatial Filtering & Coordinate Validation]
        P1 --> D1_clean[chicago_crashes_spatial_ready.csv<br/>49,385 rows]
        
        D1_clean & D2 --> P2[Temporal Date Join<br/>Strict Many-to-One Guard]
        P2 --> D_weather[chicago_crashes_with_weather.csv<br/>48,599 matched / 97.20%]

        D1_clean & D4 --> P3[KDTree Nearest-Edge Spatial Matcher]
        P3 --> D_osm[chicago_crashes_with_osm_features.csv<br/>49,385 matched / 98.77%]
    end

    subgraph Feature Engineering & Modeling
        D_osm --> FE[11 Feature Selector & ColumnTransformer]
        FE --> Split[Chronological Split:<br/>Train: 31,535 | Val: 7,884 | Test: 9,855]
        Split --> Train[Random Forest Estimator<br/>300 Trees, Balanced Class Weights]
        Train --> Artifact[urbanpulse_rf_expanded_crash_osm.joblib]
        Artifact --> SHAP[Tree SHAP Explainer]
    end

    subgraph Runtime Serving
        Artifact & SHAP --> API[FastAPI Inference & XAI Endpoints]
        API --> Client[React Frontend UI & Maps]
    end
```

---

## 4. Assistant Query Sequence Diagram (Representative Execution)

Below is the verified sequence trace for a user inquiring about model performance and decision threshold (`"What is the calibrated decision threshold and test F1 of the model?"`):

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant FE as Frontend (AssistantPage.tsx)
    participant API as FastAPI (/api/assistant/chat)
    participant LG as LangGraph Workflow
    participant TR as Tool Registry (tools.py)
    participant OLL as Ollama (qwen2.5:latest)

    User->>FE: Types query: "What is the threshold and test F1?"
    FE->>API: POST /api/assistant/chat {message: "...", history: [...]}
    Note over FE,API: HTTP Timeout configured to 65.0s
    API->>LG: invoke({"user_message": "...", "messages": [...]})
    
    LG->>LG: Node 1: init_state (warmup check, timer start)
    LG->>LG: Node 2: classify_intent
    Note over LG: Classified as "model_inquiry" (requires domain tool)
    
    LG->>TR: Node 3: execute_tool ("get_model_evaluation_metrics")
    TR-->>LG: Returns: {model: "Random Forest", threshold: 0.47, test_f1: 0.4547, roc_auc: 0.7606}
    
    LG->>OLL: Node 4: generate_answer (Prompt + System Context + Tool Output)
    Note over LG,OLL: HTTP POST http://127.0.0.1:11434/api/generate (Timeout: 45s)
    OLL-->>LG: Generates natural language answer citing metrics
    
    LG->>LG: Node 5: validate_answer (checks for hallucinations vs tool output)
    Note over LG: Answer verified: citations match tool payload
    
    LG-->>API: Returns State: {answer, execution_mode: "ollama_langgraph", citations, trace}
    API-->>FE: HTTP 200 JSON Response (Latency: ~8.1s)
    FE->>User: Displays answer with "AI-Generated" badge & tool citation cards
```

---

## 5. Component to Source File Mapping

| Architectural Component | Source File Path | Primary Responsibilities | Tested & Verified |
| :--- | :--- | :--- | :--- |
| **API Entrypoint & CORS** | `backend/app/main.py` | FastAPI application initialization, CORS configuration, router inclusion, startup logging. | Yes |
| **App Configuration** | `backend/app/core/config.py` | Pydantic BaseSettings loading `.env` variables (`OLLAMA_BASE_URL`, `OLLAMA_MODEL`, timeouts). | Yes |
| **Crash Service** | `backend/app/services/crash_service.py` | Crash dataset loader, KPI calculations, bounding box filtering, spatial slicing. | Yes |
| **Spatial Service** | `backend/app/services/spatial_service.py` | Hexagonal binning calculations, spatial density clustering, hot-spot generation. | Yes |
| **Studio Service** | `backend/app/services/studio_service.py` | Cross-domain dataset alignment validation, schema checking, join coverage metrics. | Yes |
| **Prediction Service** | `backend/app/services/prediction_service.py` | Pre-trained `.joblib` model loading, input vector validation, probability thresholding. | Yes |
| **Explainability Service**| `backend/app/services/explainability_service.py` | SHAP summary loader, feature importance ranking, waterfall plot generator. | Yes |
| **Network & Scenario Svc**| `backend/app/services/network_service.py` | OSM GraphML graph loader, arterial corridor risk profiles, speed reduction simulation. | Yes |
| **Alert Engine** | `backend/app/services/alert_service.py` | Real-time threshold evaluation, priority queue, mitigation recommendations. | Yes |
| **Provenance Service** | `backend/app/services/provenance_service.py` | SHA-256 dataset hashing, schema invariant validation, pipeline audit tracking. | Yes |
| **Assistant Facade** | `backend/app/services/assistant_service.py` | LangGraph agent execution facade, timeout guard, execution mode tagging. | Yes |
| **LangGraph State Graph** | `src/urbanpulse/agents/langgraph_assistant.py` | 6-node state graph definition, conditional edges, error trapping, fallback routing. | Yes |
| **Ollama Client Agent** | `src/urbanpulse/agents/llm_reasoning_agent.py` | Ollama HTTP REST client, system prompt injection, response parsing, keep-alive handling. | Yes |
| **Domain Tool Registry** | `src/urbanpulse/agents/tools.py` | 8 grounded functions providing verifiable facts to the agent. | Yes |
| **Frontend Router & Nav** | `frontend/src/App.tsx`, `Sidebar.tsx` | Client-side routing across 12 views, active navigation state, mobile drawer. | Yes |
| **Vite Dev Server Proxy** | `frontend/vite.config.ts` | Development proxy forwarding `/api` requests to `http://127.0.0.1:8000`. | Yes |

---

## 6. Deterministic Fallback & Fault Tolerance Mechanisms

The system employs a strict fault-tolerance architecture:
1. **Ollama Timeout Resilience:** The Ollama HTTP request timeout is bounded at **45.0 seconds** in `llm_reasoning_agent.py`. If the local GPU/CPU fails to return tokens within 45s, the request aborts gracefully.
2. **Frontend Resilience Window:** The frontend API client timeout is set to **65.0 seconds** in `frontend/src/services/api.ts`, ensuring that backend fallback logic executes and returns a 200 OK structured response rather than triggering an uncaught browser network failure.
3. **Deterministic Fallback Generator:** If Ollama is offline, times out, or returns invalid syntax, LangGraph routes the workflow to `deterministic_fallback_node`. This node resolves the query using deterministic rule-based tool outputs and marks `execution_mode: "deterministic_fallback"`.
4. **UI Transparency:** The frontend UI evaluates `execution_mode` on every response and renders either an indigo `"AI-Generated (qwen2.5:latest)"` badge or an amber `"Deterministic Fallback"` badge alongside factual citation cards.
