from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class CitationReference(BaseModel):
    title: str
    source_type: str  # "dataset", "model", "provenance_manifest", "research_report"
    path: str
    metric_or_fact: str


class AssistantMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str
    timestamp_utc: str


class AssistantChatRequest(BaseModel):
    query: str = Field(..., description="User question about UrbanPulse datasets, models, metrics, or research findings")
    conversation_history: Optional[List[AssistantMessage]] = Field(default=[], description="Previous conversation turns")
    topic_category: Optional[str] = Field(None, description="Optional filter topic: 'models', 'datasets', 'provenance', 'spatial', 'limitations'")


class AssistantChatResponse(BaseModel):
    query: str
    answer: str
    topic_category: str
    confidence_level: str  # "verified_fact", "model_estimate", "exploratory_finding", "unobserved_limitation"
    citations: List[CitationReference]
    verified_data_points: Dict[str, Any]
    is_llm_augmented: bool
    execution_mode: str = Field("deterministic_fallback", description="Execution mode: 'ollama_langgraph' | 'deterministic_fallback' | 'error'")
    model_name: Optional[str] = Field(None, description="Local Ollama model name when executed via LLM")
    graph_nodes_executed: Optional[List[str]] = Field(None, description="Sequential list of LangGraph nodes executed")
    scientific_disclaimer: str
    timestamp_utc: str


class AssistantSuggestionItem(BaseModel):
    id: str
    title: str
    query: str
    category: str
    description: str
