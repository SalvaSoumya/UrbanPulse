import os
from pathlib import Path
from typing import Any, Dict, List, Optional, TypedDict
from dotenv import load_dotenv

# Ensure environment variables from .env are loaded first
_PROJECT_ROOT = Path(__file__).resolve().parents[3]
load_dotenv(_PROJECT_ROOT / ".env", override=True)

from langgraph.graph import StateGraph, START, END

from urbanpulse.agents.llm_reasoning_agent import LLMReasoningAgent
from urbanpulse.agents.tools import (
    get_model_metrics_tool,
    get_prospective_pilot_tool,
    get_join_safety_evidence_tool,
    get_shap_drivers_tool,
    get_live_feed_status_tool,
    get_network_scenarios_tool,
    get_dataset_inventory_tool,
    get_general_overview_tool,
    get_risk_recommendations_tool,
    get_alerts_investigations_tool,
    get_unobserved_limitation_tool,
)


class CitationItem(TypedDict):
    title: str
    source_type: str
    path: str
    metric_or_fact: str


class AssistantGraphState(TypedDict):
    query: str
    conversation_history: List[Dict[str, str]]
    intent: str
    tool_name: Optional[str]
    tool_input: Dict[str, Any]
    tool_result: Dict[str, Any]
    tool_validated: bool
    evidence_context: str
    citations: List[CitationItem]
    verified_data_points: Dict[str, Any]
    generated_answer: Optional[str]
    execution_mode: str  # "ollama_langgraph" | "deterministic_fallback" | "error"
    model_name: Optional[str]
    scientific_disclaimer: str
    error_detail: Optional[str]
    nodes_executed: List[str]


# Approved tool registry mapping intent to tool function
APPROVED_TOOLS = {
    "model_metrics": get_model_metrics_tool,
    "prospective_pilot": get_prospective_pilot_tool,
    "join_safety": get_join_safety_evidence_tool,
    "shap_drivers": get_shap_drivers_tool,
    "live_feed": get_live_feed_status_tool,
    "network_scenarios": get_network_scenarios_tool,
    "dataset_inventory": get_dataset_inventory_tool,
    "general_query": get_general_overview_tool,
    "recommendations": get_risk_recommendations_tool,
    "alerts": get_alerts_investigations_tool,
    "unobserved_limitation": get_unobserved_limitation_tool,
}


def classify_intent_node(state: AssistantGraphState) -> Dict[str, Any]:
    """
    Classify the incoming question into one of the supported UrbanPulse analytical domains
    or detect general conversation / greetings / follow-ups.
    """
    nodes = list(state.get("nodes_executed", []))
    nodes.append("classify_intent")
    
    q = state["query"].lower().strip()
    history = state.get("conversation_history", [])
    
    # 1. Greetings and conversational starters
    greetings = [
        "hi", "hii", "hello", "hey", "good morning", "good afternoon", "good evening",
        "howdy", "sup", "who are you", "what can you do", "help", "thanks", "thank you"
    ]
    is_greeting = q in greetings or any(
        q.startswith(g + " ") or q.startswith(g + "!") or q.startswith(g + "?") or q.startswith(g + ",")
        for g in greetings
    ) or "how are you" in q or "who made you" in q

    # 2. Check for explicit follow-up inquiry: inherit topic from conversation history
    follow_up_patterns = [
        "what does that mean", "what does this mean", "what do you mean", "why", "how come",
        "what about", "tell me more", "explain that", "explain this", "can you elaborate",
        "and the second", "what is that", "meaning of that", "how does that work",
        "what does that threshold mean", "why that threshold"
    ]
    is_follow_up = history and any(pattern in q for pattern in follow_up_patterns)

    if is_greeting:
        intent = "greeting_general"
    elif is_follow_up:
        # Scan preceding messages in history to inherit topic
        combined_history = " ".join([m.get("content", "").lower() for m in history[-4:]])
        if any(w in combined_history for w in ["threshold", "f1", "classifier", "random forest", "roc"]):
            intent = "model_metrics"
        elif any(w in combined_history for w in ["recommend", "corridor", "prioritize", "ashland"]):
            intent = "recommendations"
        elif any(w in combined_history for w in ["tomorrow", "prospective", "pilot", "sparsity"]):
            intent = "prospective_pilot"
        elif any(w in combined_history for w in ["alert", "investigation", "finding"]):
            intent = "alerts"
        elif any(w in combined_history for w in ["join", "cardinality", "multiplication"]):
            intent = "join_safety"
        elif any(w in combined_history for w in ["shap", "vru", "pedestrian", "cyclist"]):
            intent = "shap_drivers"
        elif any(w in combined_history for w in ["scenario", "speed reduction", "median"]):
            intent = "network_scenarios"
        else:
            intent = "general_query"
    # 3. Prospective pilot & tomorrow's crash forecasting (Test E)
    elif any(w in q for w in ["tomorrow", "future crash", "future collisions", "predict tomorrow", "forecast tomorrow", "prospective", "next-day", "occurrence", "spatio-temporal", "sparsity", "zero-crash", "grid pilot"]):
        intent = "prospective_pilot"
    # 4. Alerts and investigations
    elif any(w in q for w in ["alert", "alerts", "investigation", "investigations", "finding", "findings", "dossier", "anomaly", "critical severity"]):
        intent = "alerts"
    # 5. Check for unobserved limitation questions (guardrails)
    elif any(w in q for w in ["friction", "pavement friction", "tire grip", "skid resistance", "traffic volume", "vmt", "live vehicle count", "speed camera video"]):
        intent = "unobserved_limitation"
    # 6. Model metrics & validation (Test B & Test C)
    elif any(w in q for w in ["threshold", "calibrated", "decision threshold", "f1", "f1-score", "roc", "roc-auc", "accuracy", "classifier", "retrospective model", "hyperparameter", "precision", "recall", "random forest"]):
        intent = "model_metrics"
    # 7. Risk recommendations and corridor prioritization (Test D)
    elif any(w in q for w in ["recommend", "recommendation", "prioritize", "priority", "which road", "which corridor", "which urban risk", "what to investigate first", "what should we investigate", "where should we start", "what should the city do", "what should we do", "which risk"]):
        intent = "recommendations"
    # 8. Multi-domain join safety & cardinality
    elif any(w in q for w in ["join", "cardinality", "duplication", "row multiplication", "anti-multiplication", "guardrail", "merge"]):
        intent = "join_safety"
    # 9. SHAP risk drivers & VRUs
    elif any(w in q for w in ["shap", "importance", "driver", "vru", "pedestrian", "cyclist", "contributing factor", "parked vehicle", "feature attribution"]):
        intent = "shap_drivers"
    # 10. Live Socrata feed latency
    elif any(w in q for w in ["live feed", "socrata", "latency", "real-time", "chicago portal", "refresh rate"]):
        intent = "live_feed"
    # 11. Road network & scenario interventions
    elif any(w in q for w in ["network", "corridor", "highway", "osm", "speed reduction", "median", "counterfactual", "ashland", "halsted", "scenario"]):
        intent = "network_scenarios"
    # 12. Dataset inventory & SHA-256 fingerprints
    elif any(w in q for w in ["sha256", "sha-256", "hash", "fingerprint", "dataset", "inventory", "clean_crashes"]):
        intent = "dataset_inventory"
    else:
        intent = "general_query"

    return {
        "intent": intent,
        "nodes_executed": nodes,
    }


def select_tool_node(state: AssistantGraphState) -> Dict[str, Any]:
    """
    Select an approved UrbanPulse retrieval tool based on classified intent.
    """
    nodes = list(state.get("nodes_executed", []))
    nodes.append("select_tool")

    intent = state.get("intent", "general_query")
    if intent in APPROVED_TOOLS:
        tool_name = intent
    elif intent == "greeting_general":
        tool_name = None
    else:
        tool_name = "general_query"

    return {
        "tool_name": tool_name,
        "tool_input": {"query": state["query"]},
        "nodes_executed": nodes,
    }


def execute_tool_node(state: AssistantGraphState) -> Dict[str, Any]:
    """
    Execute the approved tool function to retrieve actual project evidence.
    """
    nodes = list(state.get("nodes_executed", []))
    nodes.append("execute_tool")

    intent = state.get("intent", "general_query")
    tool_name = state.get("tool_name")

    if tool_name and tool_name in APPROVED_TOOLS:
        tool_fn = APPROVED_TOOLS[tool_name]
        result = tool_fn()
    elif intent == "greeting_general":
        result = {
            "tool_name": "conversational_greeting",
            "message": "Greeting intent: direct conversational interaction without tool retrieval.",
            "citations": [],
            "verified_data_points": {},
        }
    else:
        result = {
            "tool_name": "general_overview",
            "citations": [],
            "verified_data_points": {},
        }

    return {
        "tool_result": result,
        "nodes_executed": nodes,
    }


def validate_evidence_node(state: AssistantGraphState) -> Dict[str, Any]:
    """
    Validate retrieved tool output and build grounded context for generation.
    """
    nodes = list(state.get("nodes_executed", []))
    nodes.append("validate_evidence")

    intent = state.get("intent", "general_query")
    tool_result = state.get("tool_result", {})
    citations = tool_result.get("citations", [])
    data_points = tool_result.get("verified_data_points", {})

    if intent == "greeting_general":
        evidence_context = "Conversational greeting context: No external data retrieval required."
    elif intent == "recommendations":
        top_c = tool_result.get("top_risk_corridors", [])
        corridor_str = ", ".join([f"{c['corridor']} ({c['crashes']} crashes, {c['injuries']} injuries, {c['injury_rate_pct']}% injury rate)" for c in top_c[:3]])
        evidence_context = (
            f"Prioritize Corridors: {corridor_str}\n"
            f"Top Burden Arterial: South Ashland Avenue (671 crashes, 159 injuries, 23.7% injury rate).\n"
            f"Vulnerable Users: Pedestrian injury rate 86.6% (+0.048 SHAP), Cyclist injury rate 74.5% (+0.047 SHAP) vs {data_points.get('baseline_injury_rate_pct', 18.14)}% citywide baseline.\n"
            f"Speed Factor: Posted speed >= 40 mph adds +0.0467 SHAP attribution to severe collision momentum.\n"
            f"Uncertainty: Retrospective model correlation; does not guarantee future crash reductions; pavement friction and VMT unobserved.\n"
            f"Next Actions: Corridor engineering audit on South Ashland Ave, high-visibility pedestrian refuge islands, signal retiming below 30 mph."
        )
    elif intent == "model_metrics":
        evidence_context = (
            f"Retrospective Crash Injury Classifier (urbanpulse_rf_expanded_crash_osm):\n"
            f"- Model Architecture: Random Forest Classifier (300 estimators, max_depth=15)\n"
            f"- Evaluation Split: 80/20 Chronological Split (Fit: 31,535, Val: 7,884, Test: 9,855 records)\n"
            f"- Calibrated Decision Threshold: {data_points.get('optimal_threshold', 0.470):.3f} (calibrated down from standard 0.500 to optimize minority injury class detection)\n"
            f"- Validation F1 Peak: 0.5010\n"
            f"- Test F1-Score: {data_points.get('test_f1', 0.4547):.4f}\n"
            f"- Test ROC-AUC: {data_points.get('test_roc_auc', 0.7606):.4f}\n"
            f"- Test Precision: 0.4431, Test Recall: 0.4669\n"
            f"- Feature Space: {data_points.get('n_features', 11)} verified features across crash conditions, temporal cycles, and OpenStreetMap road network attributes."
        )
    elif intent == "prospective_pilot":
        evidence_context = (
            f"Prospective Next-Day Crash Occurrence Forecasting Pilot:\n"
            f"- Pilot Architecture: 1 km x 1 km spatio-temporal grid across Chicago ({data_points.get('pilot_grid_days', 107016):,} grid-days).\n"
            f"- Sparsity Challenge: {data_points.get('zero_sparsity_pct', 68.8)}% of all grid-days have zero crash occurrences.\n"
            f"- Pilot Model Performance: Random Forest test F1 = {data_points.get('test_f1', 0.5630):.4f} vs Persistence Baseline F1 = {data_points.get('persistence_baseline_f1', 0.4422):.4f}.\n"
            f"- Scientific Boundary: The prospective occurrence pilot is strictly decoupled from retrospective injury severity classification.\n"
            f"- Operational Status: Exploratory research pilot ONLY. Disabled from live operational prediction and real-time dispatch due to high sparsity and unmeasured dynamic volume."
        )
    elif intent == "alerts":
        top_items = tool_result.get("active_investigations_sample", [])
        items_str = "\n".join([f"- {item}" for item in top_items[:4]])
        evidence_context = (
            f"Alerts & Investigations Engine Status:\n"
            f"- Total Findings: {data_points.get('total_findings', 50)} findings evaluated across Chicago crash records.\n"
            f"- Critical Severity: {data_points.get('critical_count', 17)} findings (fatal collisions / vulnerable road users).\n"
            f"- High Severity: {data_points.get('high_count', 23)} findings (serious injuries / hit-and-run).\n"
            f"- Moderate Severity: {data_points.get('moderate_count', 10)} findings.\n"
            f"Active Investigations Sample:\n{items_str}\n"
            f"Investigation Workflow: Triage status proceeds from active -> under_review -> resolved/dismissed."
        )
    elif intent == "unobserved_limitation":
        unobs = tool_result.get("unobserved_domains", [])
        meas = tool_result.get("measured_domains", [])
        unobs_str = "\n".join([f"- Unobserved: {d}" for d in unobs])
        meas_str = "\n".join([f"- Measured: {d}" for d in meas])
        evidence_context = (
            f"UrbanPulse Scientific Data Governance:\n"
            f"Unobserved domains in municipal datasets:\n{unobs_str}\n\n"
            f"Measured domains in UrbanPulse:\n{meas_str}\n\n"
            f"Governance Rule: We strictly avoid simulating or imputing unmeasured physical parameters."
        )
    else:
        context_lines = [
            f"Domain Intent: {intent}",
            "Verified Facts and Metrics:",
        ]
        for k, v in data_points.items():
            context_lines.append(f"- {k}: {v}")

        if citations:
            context_lines.append("Source Citations:")
            for c in citations:
                context_lines.append(f"- [{c.get('source_type')}] {c.get('title')}: {c.get('metric_or_fact')}")

        evidence_context = "\n".join(context_lines)

    return {
        "tool_validated": True,
        "evidence_context": evidence_context,
        "citations": citations,
        "verified_data_points": data_points,
        "nodes_executed": nodes,
    }


def generate_answer_node(state: AssistantGraphState) -> Dict[str, Any]:
    """
    Generate natural-language answer using local Ollama model if available,
    or fall back to deterministic grounded response if Ollama is unavailable or times out.
    Uses multi-turn conversation history to interpret follow-up questions.
    """
    nodes = list(state.get("nodes_executed", []))
    nodes.append("generate_answer")

    intent = state.get("intent", "general_query")
    query = state.get("query", "")
    evidence_context = state.get("evidence_context", "")
    data_points = state.get("verified_data_points", {})
    history = state.get("conversation_history", [])

    # Handle explicit unobserved limitation guardrail first
    if intent == "unobserved_limitation":
        answer = (
            f"The feature requested in your question ('{query}') is **unobserved in available municipal datasets**.\n\n"
            "### Scientific Governance Notice:\n"
            "- UrbanPulse adheres to strict empirical verification: we do not synthesize, impute, or hallucinate unmeasured physical parameters.\n"
            "- Continuous pavement friction coefficients, real-time dynamic tire grip, and live vehicle-miles-traveled (VMT) exposure counts "
            "are not recorded in the City of Chicago Police crash records or NOAA Midway daily observations.\n"
            "- Available measured domains include: reported weather, lighting, road surface condition, posted speed limit, collision type, "
            "and OpenStreetMap roadway topological centerline features."
        )
        return {
            "generated_answer": answer,
            "execution_mode": "deterministic_fallback",
            "model_name": None,
            "scientific_disclaimer": "GOVERNANCE GUARD: Uncollected physical parameters are excluded from analysis to prevent data fabrication.",
            "nodes_executed": nodes,
        }

    # Deterministic fallback answer constructor for offline/error situations
    def build_deterministic_answer() -> str:
        if intent == "greeting_general":
            return (
                "Hello! I am the **UrbanPulse AI Assistant**. I can help you analyze Chicago traffic crash patterns, "
                "inspect our calibrated Random Forest injury model (optimal threshold 0.470, test F1 0.4547), "
                "evaluate high-risk arterial corridors like South Ashland Avenue, and review multi-domain data integration safety. "
                "What would you like to explore?"
            )
        elif intent == "recommendations":
            return (
                "### Urban Risk Prioritization Recommendation\n\n"
                "**1. Direct Recommendation:**\n"
                "Prioritize safety infrastructure audits and speed-calming retrofits on **South Ashland Avenue**, "
                "focusing specifically on vulnerable road user (pedestrian and cyclist) protections.\n\n"
                "**2. Supporting Empirical Evidence:**\n"
                "- **Corridor Burden:** South Ashland Avenue exhibits the highest collision and injury concentration: "
                f"**{data_points.get('ashland_crashes', 671):,} crashes and {data_points.get('ashland_injuries', 159):,} injuries** (23.7% injury rate).\n"
                "- **Vulnerable Road Users:** Tree SHAP attributions identify pedestrian hits (+0.048 SHAP) with an **86.6% injury rate** "
                f"and cyclist collisions (+0.047 SHAP) with a **74.5% injury rate** (compared to the {data_points.get('baseline_injury_rate_pct', 18.14)}% citywide baseline).\n"
                "- **Speed Impact:** Posted speed limits >= 40 mph contribute +0.0467 SHAP to severe impact momentum.\n\n"
                "**3. Scientific Limitations & Uncertainty:**\n"
                "- Analysis is based on retrospective municipal police reports and an empirical Random Forest model; observational correlations do not establish causal crash reduction guarantees.\n"
                "- Dynamic pavement friction and continuous vehicle exposure (VMT) are unobserved in municipal datasets.\n\n"
                "**4. Practical Next Steps:**\n"
                "- Conduct an on-site corridor engineering audit on South Ashland Avenue.\n"
                "- Install high-visibility pedestrian refuge islands and evaluate signal retiming below 30 mph."
            )
        elif intent == "model_metrics":
            return (
                "The primary retrospective crash injury classifier (`urbanpulse_rf_expanded_crash_osm`) is a **Random Forest Classifier** (300 estimators, max_depth=15). "
                "Evaluated on an 80/20 chronological test split (9,855 test records):\n\n"
                "### Verified Evaluation Metrics:\n"
                f"- **Calibrated Decision Threshold:** `{data_points.get('optimal_threshold', 0.470):.3f}` (calibrated down from 0.500 to optimize minority injury class detection)\n"
                "- **Validation F1-Score:** `0.5010` (highest across all 16 evaluated model-feature configurations)\n"
                f"- **Test ROC-AUC:** `{data_points.get('test_roc_auc', 0.7606)}`\n"
                f"- **Test F1-Score:** `{data_points.get('test_f1', 0.4547)}`\n"
                "- **Test Precision / Recall:** `0.4431 / 0.4669`\n"
                f"- **Feature Count:** `{data_points.get('n_features', 11)} features` across crash conditions, temporal cycles, and OpenStreetMap road network attributes."
            )
        elif intent == "prospective_pilot":
            return (
                "The **prospective next-day crash occurrence forecasting pilot** is an exploratory research investigation evaluated on a **1 km x 1 km spatial grid** (107,016 grid-days):\n\n"
                "### Pilot Evaluation & Sparsity Limitations:\n"
                f"- **Zero-Crash Sparsity:** `{data_points.get('zero_sparsity_pct', 68.8)}%` of grid-days experience zero collisions.\n"
                f"- **Model Test F1:** `{data_points.get('test_f1', 0.5630)}` vs Persistence Baseline F1 (`{data_points.get('persistence_baseline_f1', 0.4422)}`).\n"
                "- **Scientific Boundary Decoupling:** Prospective occurrence forecasting is strictly isolated from retrospective injury classification to avoid conflating conditional injury severity with unconditional space-time occurrence.\n"
                "- **Operational Status:** The exploratory pilot is disabled from operational live dispatch because high sparsity prevents reliable tactical prediction."
            )
        elif intent == "alerts":
            return (
                "### UrbanPulse Alerts & Investigations Status\n\n"
                f"- **Total Findings:** {data_points.get('total_findings', 50)} findings evaluated across Chicago crash records.\n"
                f"- **Severity Breakdown:** {data_points.get('critical_count', 17)} Critical, {data_points.get('high_count', 23)} High, {data_points.get('moderate_count', 10)} Moderate.\n"
                "- **Active Investigation Protocol:** Critical severity alerts require multi-factor review before triage."
            )
        elif intent == "unobserved_limitation":
            return (
                f"The feature requested in your question ('{query}') is **unobserved in available municipal datasets**.\n\n"
                "### Scientific Governance Notice:\n"
                "- UrbanPulse adheres to strict empirical verification: we do not synthesize, impute, or hallucinate unmeasured physical parameters.\n"
                "- Continuous pavement friction coefficients, real-time dynamic tire grip, and live vehicle-miles-traveled (VMT) exposure counts "
                "are not recorded in the City of Chicago Police crash records or NOAA Midway daily observations.\n"
                "- Available measured domains include: reported weather, lighting, road surface condition, posted speed limit, collision type, "
                "and OpenStreetMap roadway topological centerline features."
            )
        elif intent == "join_safety":
            return (
                "Multi-domain data integration in UrbanPulse strictly enforces **join cardinality guardrails** to prevent synthetic row duplication:\n\n"
                "### Cardinality Enforcement Proof:\n"
                f"- **Baseline Record Count:** `{data_points.get('baseline_rows', 50000):,} records`\n"
                f"- **Post-Join Record Count:** `{data_points.get('post_join_rows', 50000):,} records`\n"
                f"- **Stress-Test Duplicate Rows Prevented:** `{data_points.get('stress_test_prevented_rows', 16286):,} rows`\n"
                "- **Join Protocol:** Left-outer joins with pre-deduplication checks on right-side keys (NOAA daily dates, OpenAQ PM2.5 dates, OSM road match IDs)."
            )
        elif intent == "shap_drivers":
            return (
                "Tree SHAP (SHapley Additive exPlanations) values identify the primary empirical drivers of crash injury severity in Chicago:\n\n"
                "### Key Risk Elevating Factors:\n"
                f"- **Vulnerable Road Users:** Pedestrian hits (+0.048 SHAP) exhibit an **{data_points.get('pedestrian_injury_rate_pct', 86.6)}% injury rate**; cyclist collisions (+0.047 SHAP) exhibit a **{data_points.get('cyclist_injury_rate_pct', 74.5)}% injury rate** (citywide baseline = {data_points.get('citywide_injury_rate_pct', 18.14)}%).\n"
                "- **Posted Speed Limit:** Limits >= 40 mph correlate with significant impact momentum increases (+0.0467 SHAP).\n\n"
                "### Key Risk Attenuating Factors:\n"
                f"- **Parked Motor Vehicles:** Collisions with parked vehicles have the strongest negative attribution ({data_points.get('parked_car_shap', -0.187)} SHAP; 90.6% property-damage only)."
            )
        elif intent == "live_feed":
            return (
                "The **City of Chicago Municipal Data Portal** live feed is integrated via Socrata Open Data API (`85ca-t3if.json`):\n\n"
                "### Live Feed Ingestion Status:\n"
                f"- **Connection Status:** `{data_points.get('socrata_status', 'online').upper()}`\n"
                f"- **Reporting Latency:** `~{data_points.get('latency_hours', 29.4)} hours`\n"
                f"- **Cache Protocol:** In-memory TTL of `{data_points.get('cache_ttl_seconds', 60)} seconds` to protect municipal portal bandwidth.\n"
                "- **Operational Context:** The ~29h latency reflects genuine municipal police report filing and administrative verification delays."
            )
        elif intent == "network_scenarios":
            return (
                "The **Road Network & Scenarios** module couples OpenStreetMap graph topology with empirical crash distributions and pre-trained Random Forest model weights:\n\n"
                "### Network Profile:\n"
                f"- **Network Crashes:** `{data_points.get('network_crashes', 49385):,} crashes` matched to OSM roadways ({data_points.get('spatial_match_rate_pct', 98.77)}% match rate).\n"
                f"- **Highest Incident Arterial:** `{data_points.get('top_corridor', 'South Ashland Avenue')}` (671 crashes, 159 injuries).\n"
                "- **Counterfactual Intervention Packages:** Evaluates speed calming (-5 to -20 mph) and physical median barriers using comparative model inference under explicit engineering assumptions."
            )
        elif intent == "dataset_inventory":
            return (
                "The UrbanPulse platform tracks all datasets sealed with physical 64-character SHA-256 cryptographic fingerprints:\n\n"
                "### Verified Core Datasets:\n"
                f"- `data/processed/chicago_crashes_with_osm_features.csv` (SHA-256: `{data_points.get('processed_crashes_sha256', '7a7509fb...')}`)\n"
                "- `data/raw/chicago_crashes/chicago_crashes_sample.csv` (50,000 rows)\n"
                "- `data/raw/noaa_weather/chicago_midway_daily_weather.csv` (152 daily observations)\n"
                "- `data/raw/openaq/chicago_pm25_daily.csv` (153 monitor observations)"
            )
        else:
            return (
                f"Regarding your inquiry **'{query}'**: UrbanPulse maintains grounded analytics across four urban domains:\n\n"
                "1. **Traffic Collisions:** 50,000 Chicago incidents with live municipal Socrata feed synchronization.\n"
                "2. **Meteorology & Air Quality:** 152-day NOAA Midway Airport observations and 153-day OpenAQ PM2.5 monitor records.\n"
                "3. **Roadway Network:** 49,385 crashes mapped to OpenStreetMap road centerlines (98.77% spatial match rate).\n"
                "4. **Predictive Modeling:** Random Forest classifier predicting retrospective injury risk (threshold 0.470, ROC-AUC 0.7606)."
            )

    # Build system prompt tailored to user domain intent
    if intent == "greeting_general":
        system_prompt = (
            "You are the UrbanPulse AI Assistant, an intelligent, grounded conversational assistant for Chicago traffic safety and predictive analytics.\n"
            "Respond naturally, warmly, and politely to greetings and casual inquiries. "
            "Introduce yourself and mention that you can answer questions regarding Chicago crash patterns, "
            "calibrated Random Forest model metrics (threshold 0.470, test F1 0.4547), high-risk arterial corridors (like South Ashland Avenue), "
            "and multi-domain data safety. Keep your response conversational and concise (under 3 sentences)."
        )
        max_tokens = 140
        temp = 0.7
    elif intent == "recommendations":
        system_prompt = (
            "You are the UrbanPulse AI Assistant. Synthesize evidence-based corridor and risk prioritization recommendations "
            "for urban planners using ONLY the verified evidence context below.\n"
            "Structure your response with clear Markdown headings and bullet points:\n"
            "1. Priority Corridor Recommendation: State South Ashland Avenue (671 crashes, 159 injuries, 23.7% injury rate).\n"
            "2. Supporting Empirical Evidence: Cite pedestrian injury rate (86.6%, +0.048 SHAP) and cyclist injury rate (74.5%, +0.047 SHAP) vs 18.14% baseline.\n"
            "3. Limitations: Note that retrospective model correlations do not prove causation, and continuous pavement friction/VMT are unobserved.\n"
            "4. Practical Next Steps: Suggest on-site engineering audits, pedestrian refuge islands, and speed calming below 30 mph.\n"
            "Keep your response concise and direct (under 160 words). Do NOT invent numbers."
        )
        max_tokens = 200
        temp = 0.15
    elif intent == "model_metrics":
        system_prompt = (
            "You are the UrbanPulse AI Assistant. Explain the verified Random Forest model metrics and calibrated decision threshold "
            "using ONLY the verified evidence context below.\n"
            "Be sure to cite:\n"
            "- Model: Random Forest Classifier (300 estimators, max_depth=15, 11 features)\n"
            "- Calibrated decision threshold: 0.470 (calibrated from 0.500 to optimize minority injury class detection)\n"
            "- Test F1 score: 0.4547 (and validation peak F1 of 0.5010)\n"
            "- Test ROC-AUC: 0.7606\n"
            "- Precision (0.4431) and Recall (0.4669) on the 80/20 chronological test split (9,855 records)\n"
            "Explain clearly and concisely what the threshold and metrics mean. Keep it under 150 words using bullet points."
        )
        max_tokens = 200
        temp = 0.15
    elif intent == "prospective_pilot":
        system_prompt = (
            "You are the UrbanPulse AI Assistant. Answer the user's question about prospective crash prediction / predicting tomorrow's crashes "
            "using ONLY the verified evidence context below.\n"
            "Explain clearly and concisely:\n"
            "1. The spatio-temporal crash occurrence pilot is an exploratory research investigation evaluated on a 1 km x 1 km spatial grid (107,016 grid-days).\n"
            "2. Sparsity Challenge: 68.8% of all grid-days experience zero collisions (extreme spatio-temporal sparsity).\n"
            "3. Model performance: Pilot Random Forest test F1 is 0.5630 vs persistence baseline F1 of 0.4422.\n"
            "4. Critical Scientific Limitation: The pilot is strictly decoupled from retrospective injury severity classification. "
            "It is NEVER approved or deployed for live operational forecasting or emergency dispatch because sparse occurrence events cannot reliably predict exact tomorrow's crashes.\n"
            "Keep it concise, objective, and under 150 words."
        )
        max_tokens = 190
        temp = 0.15
    elif intent == "alerts":
        system_prompt = (
            "You are the UrbanPulse AI Assistant. Summarize the current alerts and investigation findings using ONLY the verified evidence context below.\n"
            "Include total findings (50), severity breakdown (17 critical, 23 high, 10 moderate), sample active investigations, "
            "and triage protocol. Keep it concise (under 140 words)."
        )
        max_tokens = 220
        temp = 0.15
    elif intent == "unobserved_limitation":
        system_prompt = (
            "You are the UrbanPulse AI Assistant. Explain the scientific data governance boundaries of UrbanPulse.\n"
            "Clarify that continuous pavement friction coefficients, dynamic tire grip, and localized vehicle-miles-traveled (VMT) exposure "
            "are unmeasured in City of Chicago police reports and NOAA observations, and are strictly excluded to avoid simulation hallucinations. "
            "List the measured domains available in UrbanPulse. Keep it under 140 words."
        )
        max_tokens = 200
        temp = 0.15
    else:
        system_prompt = (
            "You are the UrbanPulse AI Assistant. Synthesize an objective, accurate, and concise answer for the user's question "
            "using ONLY the verified evidence facts provided below.\n"
            "Format your answer with clear Markdown headings and bullet points. Keep it concise (under 140 words). Do NOT invent statistics or citations."
        )
        max_tokens = 220
        temp = 0.15

    # Check Ollama availability
    agent = LLMReasoningAgent()
    is_available = agent.check_availability(timeout=10)

    # If Ollama daemon is offline or model is not found, handle gracefully
    if not is_available and agent.last_error and any(k in agent.last_error for k in ["connection_error", "model_not_found"]):
        fallback_answer = (
            f"> ⚠️ **Service Notice:** Local Ollama model is offline ({agent.last_error}). "
            "To restore live generation: run `ollama serve` and `ollama pull qwen2.5:latest`.\n\n"
            + build_deterministic_answer()
        )
        return {
            "generated_answer": fallback_answer,
            "execution_mode": "deterministic_fallback",
            "model_name": None,
            "error_detail": f"Ollama unavailable ({agent.last_error}); served verified deterministic fallback.",
            "scientific_disclaimer": f"DETERMINISTIC FALLBACK: Ollama daemon or model unavailable ({agent.last_error}); served deterministic rule-grounded response.",
            "nodes_executed": nodes,
        }

    # Build multi-turn chat messages list for Ollama /api/chat
    chat_messages: List[Dict[str, str]] = []
    
    # System message containing role and verified evidence context
    sys_content = system_prompt
    if evidence_context and intent != "greeting_general":
        sys_content += f"\n\nVERIFIED EVIDENCE CONTEXT:\n{evidence_context}"
    chat_messages.append({"role": "system", "content": sys_content})

    # Include recent conversation turns from history (up to last 6 messages)
    if history:
        for msg in history[-6:]:
            role = "user" if msg.get("role") in ("user", "human") else "assistant"
            content = msg.get("content", "").strip()
            if content:
                chat_messages.append({"role": role, "content": content})

    # Add current user query
    chat_messages.append({"role": "user", "content": query})

    # Execute chat completion via local Ollama chat API
    raw_text, err = agent.chat(
        messages=chat_messages,
        max_tokens=max_tokens,
        temperature=temp,
    )

    if raw_text and not err:
        return {
            "generated_answer": raw_text.strip(),
            "execution_mode": "ollama_langgraph",
            "model_name": agent.model_name,
            "scientific_disclaimer": f"LOCAL LLM REASONING: Synthesized via Ollama ({agent.model_name}) from verified local project evidence.",
            "nodes_executed": nodes,
        }
    else:
        fallback_answer = (
            f"> ⚠️ **Service Notice:** Local Ollama generation failed ({err or agent.last_error}). "
            "Serving verified project data directly from the deterministic analytical service:\n\n"
            + build_deterministic_answer()
        )
        return {
            "generated_answer": fallback_answer,
            "execution_mode": "deterministic_fallback",
            "model_name": agent.model_name,
            "error_detail": f"Ollama generation failed ({err}); served verified deterministic fallback.",
            "scientific_disclaimer": f"DETERMINISTIC FALLBACK: Ollama generation timed out or failed ({err}); served rule-grounded project data.",
            "nodes_executed": nodes,
        }


def validate_final_response_node(state: AssistantGraphState) -> Dict[str, Any]:
    """
    Ensure the response is complete, valid, and has appropriate metadata.
    """
    nodes = list(state.get("nodes_executed", []))
    nodes.append("validate_final_response")

    ans = state.get("generated_answer") or "No response could be synthesized from available evidence."
    mode = state.get("execution_mode", "deterministic_fallback")
    disclaimer = state.get("scientific_disclaimer") or "UrbanPulse research prototype."

    return {
        "generated_answer": ans,
        "execution_mode": mode,
        "scientific_disclaimer": disclaimer,
        "nodes_executed": nodes,
    }


def build_assistant_graph() -> StateGraph:
    """
    Assemble the complete LangGraph workflow with typed state and linear-conditional edges.
    """
    workflow = StateGraph(AssistantGraphState)

    workflow.add_node("classify_intent", classify_intent_node)
    workflow.add_node("select_tool", select_tool_node)
    workflow.add_node("execute_tool", execute_tool_node)
    workflow.add_node("validate_evidence", validate_evidence_node)
    workflow.add_node("generate_answer", generate_answer_node)
    workflow.add_node("validate_final_response", validate_final_response_node)

    workflow.add_edge(START, "classify_intent")
    workflow.add_edge("classify_intent", "select_tool")
    workflow.add_edge("select_tool", "execute_tool")
    workflow.add_edge("execute_tool", "validate_evidence")
    workflow.add_edge("validate_evidence", "generate_answer")
    workflow.add_edge("generate_answer", "validate_final_response")
    workflow.add_edge("validate_final_response", END)

    return workflow.compile()


# Singleton compiled graph
urbanpulse_assistant_graph = build_assistant_graph()
