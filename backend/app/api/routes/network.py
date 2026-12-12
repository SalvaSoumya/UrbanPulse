from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query

from backend.app.schemas.network_schema import (
    CorridorRiskProfile,
    NetworkOverviewResponse,
    NetworkScenarioRequest,
    NetworkScenarioResponse,
)
from backend.app.services.network_service import network_service

router = APIRouter(prefix="/network", tags=["Network & Scenarios"])


@router.get("/overview", response_model=NetworkOverviewResponse)
def get_network_overview():
    """
    Retrieve OpenStreetMap roadway topological metrics, functional highway class distributions,
    and spatial crash edge-matching statistics.
    """
    return network_service.get_network_overview()


@router.get("/corridors", response_model=List[CorridorRiskProfile])
def get_top_corridors(limit: int = Query(20, ge=1, le=50, description="Max corridors to return")):
    """
    Retrieve high-crash and high-injury arterial corridors in Chicago with empirical crash rates.
    """
    return network_service.get_corridors(limit=limit)


@router.post("/scenarios/evaluate", response_model=NetworkScenarioResponse)
def evaluate_network_scenario(req: NetworkScenarioRequest):
    """
    Evaluate a defensible counterfactual what-if scenario (e.g. Vision Zero speed reduction,
    median barrier retrofit) against historical cohorts using the verified Random Forest model.
    """
    try:
        return network_service.evaluate_scenario(req)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Scenario evaluation failed: {str(e)}")
