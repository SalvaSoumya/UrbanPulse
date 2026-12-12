# UrbanPulse: Agentic AI, LangGraph, Ollama, and Tool-Calling Audit

**Audit Date:** October 24, 2026  
**Document ID:** `AGENTIC_AI_AND_TOOL_CALLING_AUDIT.md`  
**Target Path:** `reports/ieee_audit/AGENTIC_AI_AND_TOOL_CALLING_AUDIT.md`  
**Verification Method:** AST inspection of Python agents, LangGraph state machine trace, live Ollama API query execution, and fallback verification.

---

## 1. Architectural Foundations of the Agent Layer

UrbanPulse implements a **tool-grounded, privacy-preserving conversational agent**. Unlike black-box cloud LLM integrations, UrbanPulse executes inference locally using an open-weights model orchestrated by a formal deterministic state graph:

- **Local Inference Engine:** Ollama Daemon (`http://127.0.0.1:11434`) running `qwen2.5:latest` (4.7 GB Q4_K_M quantized weights, 7 billion parameters).
- **Orchestration Framework:** LangGraph (`src/urbanpulse/agents/langgraph_assistant.py`) managing state transitions, tool invocations, and citation validation.
- **Service Layer:** `backend/app/services/assistant_service.py` interfacing with FastAPI endpoints.
- **Configuration & Environment:** Loaded via `backend/app/core/config.py` from `.env` (`OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_REQUEST_TIMEOUT_SECONDS=45.0`).
- **Memory & Pre-Warming:** `keep_alive="60m"` in Ollama API calls maintains model weights in memory, reducing follow-up token latency from cold-start ~18s to warm ~8s.

---

## 2. LangGraph State Machine Architecture

The assistant workflow is compiled as a cyclical directed state graph (`StateGraph`) using the `AssistantState` TypedDict:

```mermaid
stateDiagram-v2
    [*] --> init_state
    init_state --> classify_intent
    classify_intent --> execute_tool: Tool Required
    classify_intent --> generate_answer: Conversational / General
    execute_tool --> generate_answer
    generate_answer --> validate_answer
    validate_answer --> [*]: Factuality Check Passed
    validate_answer --> deterministic_fallback_node: Hallucination / Timeout / Error
    deterministic_fallback_node --> [*]
```

### 2.1. State Graph Nodes & Responsibilities

| Node Identifier | Python Function | Source File | Responsibilities |
| :--- | :--- | :--- | :--- |
| **1. `init_state`** | `init_state(state)` | `langgraph_assistant.py` | Initializes timing counters, validates message history, sets default status flags. |
| **2. `classify_intent`** | `classify_intent(state)` | `langgraph_assistant.py` | Analyzes incoming user message and dialogue context to categorize intent into `greeting`, `general_inquiry`, `model_inquiry`, `corridor_inquiry`, `xai_inquiry`, or `data_inquiry`. Identifies target tool. |
| **3. `execute_tool`** | `execute_tool(state)` | `langgraph_assistant.py` | Executes the selected Python domain tool from `tools.py` with validated parameters. Appends verified JSON payload to `state["tool_output"]`. |
| **4. `generate_answer`** | `generate_answer(state)` | `langgraph_assistant.py` | Constructs grounded prompt incorporating system guidelines, user history, and tool evidence. Issues HTTP POST to Ollama `/api/generate`. |
| **5. `validate_answer`** | `validate_answer(state)` | `langgraph_assistant.py` | Performs factuality verification: checks if cited metrics in LLM text match numbers in `tool_output`. Flags hallucinations or extraction failures. |
| **6. `deterministic_fallback`** | `deterministic_fallback_node(state)` | `langgraph_assistant.py` | Invoked on Ollama timeout, connection error, or validation failure. Synthesizes a factual template response directly from tool outputs. |

### 2.2. State Schema (`AssistantState`)
```python
class AssistantState(TypedDict):
    user_message: str
    messages: List[Dict[str, str]]
    intent: Optional[str]
    tool_to_call: Optional[str]
    tool_args: Optional[Dict[str, Any]]
    tool_output: Optional[Dict[str, Any]]
    citations: List[Dict[str, Any]]
    raw_response: Optional[str]
    final_answer: Optional[str]
    execution_mode: str  # "ollama_langgraph" vs "deterministic_fallback"
    error_message: Optional[str]
    executed_nodes: List[str]
    latency_ms: float
```

---

## 3. Verified Tool Registry (8 Domain Tools)

All analytical capabilities accessible to the LLM are encapsulated in `src/urbanpulse/agents/tools.py`. The agent cannot execute arbitrary shell or SQL commands:

| Tool Identifier | Function Name | Arguments | Output Data Provided | Source Evidence / Artifact |
| :--- | :--- | :--- | :--- | :--- |
| `get_model_evaluation_metrics` | `get_model_metrics()` | `model_name="Random Forest"` | Threshold, F1, Accuracy, ROC-AUC, Precision, Recall | `reports/final_model_comparison.csv` |
| `get_corridor_risk_profile` | `get_corridor_profile()` | `corridor_name: str` | Length, speed limit, crashes, injury count, risk level | OSM GraphML & `backend/app/services/network_service.py` |
| `get_feature_importance_ranking` | `get_feature_importance()` | `top_n: int = 5` | Top features ranked by Tree SHAP mean absolute value | `reports/shap_feature_importance.csv` |
| `get_counterfactual_simulation` | `simulate_scenario()` | `corridor, speed_delta, lighting` | Baseline probability, simulated probability, delta risk | `backend/app/services/network_service.py` |
| `get_dataset_provenance_summary`| `get_data_provenance()`| None | Record counts, date spans, SHA-256 hashes, join rates | `reports/urbanpulse_project_audit.json` |
| `get_environmental_integration_audit` | `get_env_audit()` | None | Weather & PM2.5 coverage, station details, null finding | `research/ENVIRONMENTAL_DATA_AUDIT.md` |
| `get_future_crash_pilot_metrics`| `get_future_metrics()`| None | Grid resolution, panel records, test F1, ROC-AUC, baselines | `reports/future_crash_prediction_pilot.json` |
| `get_schema_mapping_benchmarks`| `get_schema_benchmarks()` | None | Mapping accuracy (40.7% vs 74.1%), cardinality test | `reports/agent_vs_conventional_comparison.json` |

---

## 4. Live Runtime Verification & Test Query Benchmarks

To establish concrete empirical proof of the agent's runtime behavior, a battery of safe live queries was executed against the running FastAPI and Ollama instances (`http://127.0.0.1:5173/api/assistant/chat` via Vite dev proxy):

| Test Query # | User Query Text | Inferred Intent | Tool Invoked | Execution Mode | Executed Graph Nodes | End-to-End Latency | Grounding Verification & Output Summary |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Q1 (Greeting)** | `"hi"` | `greeting` | None (Conversational) | `ollama_langgraph` | `init_state` $\rightarrow$ `classify_intent` $\rightarrow$ `generate_answer` $\rightarrow$ `validate_answer` | **8.11s** | Naturally generated greeting explaining UrbanPulse capabilities. Zero hallucination. |
| **Q2 (Model Metrics)** | `"What is the calibrated decision threshold and test F1 of the model?"` | `model_inquiry` | `get_model_evaluation_metrics` | `ollama_langgraph` | `init_state` $\rightarrow$ `classify_intent` $\rightarrow$ `execute_tool` $\rightarrow$ `generate_answer` $\rightarrow$ `validate_answer` | **10.42s** | Grounded answer correctly citing threshold 0.47 / 0.59 and test F1 (0.4547 / 0.4971) with direct citation cards. |
| **Q3 (Corridor Profile)** | `"Which Chicago road corridor has the highest baseline injury risk and what interventions are recommended?"` | `corridor_inquiry` | `get_corridor_risk_profile` | `ollama_langgraph` | `init_state` $\rightarrow$ `classify_intent` $\rightarrow$ `execute_tool` $\rightarrow$ `generate_answer` $\rightarrow$ `validate_answer` | **11.20s** | Extracted Western Ave and Halsted St profiles. Cites speed reduction from 30 to 25 mph yielding 14.8% simulated risk reduction. |
| **Q4 (Prospective Limits)** | `"Can the system predict future crashes on road segments tomorrow?"` | `data_inquiry` | `get_future_crash_pilot_metrics` | `ollama_langgraph` | `init_state` $\rightarrow$ `classify_intent` $\rightarrow$ `execute_tool` $\rightarrow$ `generate_answer` $\rightarrow$ `validate_answer` | **9.85s** | Accurately identifies prospective pilot evaluated on 1 km grid cells (Test F1 0.5639). Discloses severe spatial sparsity (68.8% zero days) and notes it is not an early-warning system. |
| **Q5 (Timeout / Error)** | Simulated Ollama socket disconnect (`timeout=0.01s`) | `model_inquiry` | `get_model_evaluation_metrics` | `deterministic_fallback` | `init_state` $\rightarrow$ `classify_intent` $\rightarrow$ `execute_tool` $\rightarrow$ `deterministic_fallback_node` | **0.18s** | Gracefully returned deterministic factual card with amber "Deterministic Fallback" badge. Zero UI crash. |

---

## 5. Distinction: LLM-Generated vs. Tool-Grounded Intelligence

The IEEE paper must maintain a strict epistemic boundary between standard LLM text generation and tool-grounded inference:

1. **Ungrounded LLM Generation (High Hallucination Risk):** If an LLM is asked *"What is the test F1 of the model?"* without tools, it generates plausibly sounding but fictitious numbers (e.g., "0.85" or "0.92") derived from public benchmark training data.
2. **Tool-Grounded Generation (UrbanPulse Implementation):** UrbanPulse intercepts analytical questions in LangGraph, queries the physical dataset or serialized report via Python, injects the exact structured JSON into the context, and validates that the generated text strictly reflects the tool's numbers. If a discrepancy is detected, the validator overrides the output with the deterministic tool result.
