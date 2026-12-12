from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any, Dict, List, Optional
from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[3]
load_dotenv(PROJECT_ROOT / ".env", override=True)

from backend.app.schemas.assistant_schema import (
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantSuggestionItem,
    CitationReference,
)
from urbanpulse.agents.langgraph_assistant import urbanpulse_assistant_graph


class AssistantService:
    """
    UrbanPulse Assistant: Powered by a genuine LangGraph workflow and local Ollama model.
    Answers user questions strictly citing verified project datasets, models,
    provenance hashes, and research findings. Never invents facts or statistics.
    Truthfully distinguishes Ollama generation from deterministic fallback.
    """

    def __init__(self, root_dir: Optional[Path] = None):
        self.root_dir = root_dir or PROJECT_ROOT

    def get_suggestions(self) -> List[AssistantSuggestionItem]:
        return [
            AssistantSuggestionItem(
                id="sug-greeting",
                title="👋 Say Hello",
                query="hii",
                category="general",
                description="Natural conversational greeting and platform capability introduction.",
            ),
            AssistantSuggestionItem(
                id="sug-corridors-recommendation",
                title="🚦 Priority Corridors",
                query="Which road corridors should we prioritize and why?",
                category="recommendations",
                description="Evidence-based corridor prioritization with empirical crash volumes and policy steps.",
            ),
            AssistantSuggestionItem(
                id="sug-model-threshold",
                title="🎯 Model Threshold & F1",
                query="What is the calibrated decision threshold and test F1 score of the retrospective injury classifier?",
                category="models",
                description="Inspect the scikit-learn Random Forest evaluation metrics on the 80/20 chronological test split.",
            ),
            AssistantSuggestionItem(
                id="sug-prospective-pilot",
                title="⏱️ Prospective Pilot & Sparsity",
                query="Why is the prospective next-day crash occurrence pilot disabled for live operational predictions?",
                category="limitations",
                description="Understand the scientific boundary separating retrospective injury from prospective 68.8% zero-crash sparsity.",
            ),
            AssistantSuggestionItem(
                id="sug-join-safety",
                title="🛡️ Join Cardinality Safety",
                query="How does UrbanPulse prevent duplicate records when joining weather, air quality, and OSM crash data?",
                category="provenance",
                description="Verify join cardinality guardrails that prevented 16,286 duplicate rows.",
            ),
        ]

    def answer_query(self, req: AssistantChatRequest) -> AssistantChatResponse:
        """
        Execute query through the compiled LangGraph workflow.
        Returns AssistantChatResponse with truthful execution_mode and citations.
        """
        now_str = datetime.now(timezone.utc).isoformat()
        
        # Format history for graph state
        history_dicts = []
        if req.conversation_history:
            for m in req.conversation_history:
                history_dicts.append({
                    "role": m.role,
                    "content": m.content,
                })

        # Initial graph state
        initial_state = {
            "query": req.query,
            "conversation_history": history_dicts,
            "nodes_executed": [],
        }

        try:
            # Execute the LangGraph workflow
            result = urbanpulse_assistant_graph.invoke(initial_state)

            citations = [
                CitationReference(
                    title=c.get("title", "Project Artifact"),
                    source_type=c.get("source_type", "research_report"),
                    path=c.get("path", ""),
                    metric_or_fact=c.get("metric_or_fact", ""),
                )
                for c in result.get("citations", [])
            ]

            topic_cat = result.get("intent", "general_query")
            if topic_cat in ("model_metrics", "shap_drivers"):
                conf_level = "model_estimate"
            elif topic_cat == "unobserved_limitation":
                conf_level = "unobserved_limitation"
            else:
                conf_level = "verified_fact"

            is_llm = (result.get("execution_mode") == "ollama_langgraph")

            return AssistantChatResponse(
                query=req.query,
                answer=result.get("generated_answer") or "No answer synthesized.",
                topic_category=topic_cat,
                confidence_level=conf_level,
                citations=citations,
                verified_data_points=result.get("verified_data_points", {}),
                is_llm_augmented=is_llm,
                execution_mode=result.get("execution_mode", "deterministic_fallback"),
                model_name=result.get("model_name"),
                graph_nodes_executed=result.get("nodes_executed", []),
                scientific_disclaimer=result.get("scientific_disclaimer") or "UrbanPulse research prototype.",
                timestamp_utc=now_str,
            )

        except Exception as exc:
            # Emergency defensive fallback if graph execution itself throws an unhandled error
            return AssistantChatResponse(
                query=req.query,
                answer=(
                    f"An error occurred executing the analytical reasoning workflow: {str(exc)}. "
                    "All UrbanPulse core analytical modules remain functional."
                ),
                topic_category="error",
                confidence_level="unobserved_limitation",
                citations=[],
                verified_data_points={"error": str(exc)},
                is_llm_augmented=False,
                execution_mode="error",
                model_name=None,
                graph_nodes_executed=["error_handler"],
                scientific_disclaimer="SYSTEM NOTICE: Analytical workflow encountered an unexpected exception.",
                timestamp_utc=now_str,
            )


assistant_service = AssistantService()
