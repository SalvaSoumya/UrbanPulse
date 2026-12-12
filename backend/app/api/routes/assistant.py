from typing import List
from fastapi import APIRouter, HTTPException

from backend.app.schemas.assistant_schema import (
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantSuggestionItem,
)
from backend.app.services.assistant_service import assistant_service

router = APIRouter(prefix="/assistant", tags=["UrbanPulse Assistant"])


@router.post("/chat", response_model=AssistantChatResponse)
def ask_assistant(req: AssistantChatRequest):
    """
    Query the grounded UrbanPulse Assistant. Returns answers strictly derived from local
    project datasets, models, provenance manifests, and research evaluation reports.
    """
    if not req.query or not req.query.strip():
        raise HTTPException(status_code=400, detail="Query string cannot be empty.")
    return assistant_service.answer_query(req)


@router.get("/suggestions", response_model=List[AssistantSuggestionItem])
def get_assistant_suggestions():
    """
    Retrieve curated suggested questions spanning model thresholds, sparsity, join safety,
    SHAP attributions, live feed status, and file hashes.
    """
    return assistant_service.get_suggestions()
