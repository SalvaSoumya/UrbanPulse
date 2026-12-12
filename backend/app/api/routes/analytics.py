from typing import List
from fastapi import APIRouter, HTTPException, Query

from backend.app.schemas.analytics_schema import OverviewAnalyticsResponse
from backend.app.schemas.cross_domain_schema import (
    ColumnCompletenessResponse,
    CrossDomainResponse,
    VariableMetadata,
)
from backend.app.schemas.explainability_schema import ModelExplainabilityResponse
from backend.app.schemas.research_schema import ResearchEvaluationResponse
from backend.app.services.crash_service import crash_service
from backend.app.services.cross_domain_service import cross_domain_service
from backend.app.services.explainability_service import explainability_service
from backend.app.services.research_evaluation_service import research_evaluation_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview", response_model=OverviewAnalyticsResponse)
def get_city_overview(force_refresh: bool = Query(False, description="Bypass cache and recompute metrics")):
    """
    Return genuine historical crash metrics, time trends, and data coverage indicators
    derived from the cleaned Chicago crashes dataset.
    """
    try:
        return crash_service.get_overview_metrics(force_refresh=force_refresh)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to calculate analytics: {str(exc)}")


@router.get("/cross-domain-variables", response_model=List[VariableMetadata])
def get_cross_domain_variables():
    """Return available numeric variables for cross-domain association exploration."""
    return cross_domain_service.get_available_variables()


@router.get("/cross-domain-data", response_model=CrossDomainResponse)
def get_cross_domain_analysis(
    var_x: str = Query("posted_speed_limit", description="Variable for horizontal axis"),
    var_y: str = Query("injuries_total", description="Variable for vertical axis"),
    limit: int = Query(3000, ge=50, le=5000, description="Maximum scatter points to sample"),
):
    """
    Compute pairwise Pearson correlation, linear regression parameters, and
    renderable trendline coordinates across enriched heterogeneous variables.
    """
    try:
        return cross_domain_service.analyze_cross_domain(var_x=var_x, var_y=var_y, limit=limit)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Cross-domain analysis failed: {str(exc)}")


@router.get("/column-completeness", response_model=ColumnCompletenessResponse)
def get_column_completeness():
    """Return missingness and completeness metrics across all integrated dataset columns."""
    try:
        return cross_domain_service.get_column_completeness()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to compute completeness: {str(exc)}")


@router.get("/model-explainability", response_model=ModelExplainabilityResponse)
def get_model_explainability():
    """
    Return verified Random Forest evaluation metrics, SHAP feature importance rankings,
    and scientific caveats distinguishing retrospective injury analysis from prospective forecasts.
    """
    try:
        return explainability_service.get_explainability_summary()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to load model explainability: {str(exc)}")


@router.get("/research-evaluation", response_model=ResearchEvaluationResponse)
def get_research_evaluation():
    """
    Return comprehensive Phase 4 comparative evaluation metrics:
    - Agent-assisted vs. Conventional integration benchmarks.
    - Environmental data coverage and single-station spatial limitation audit.
    - Experiment A: Retrospective injury classification with 95% bootstrap CIs and confusion matrices.
    - Experiment B: Prospective crash occurrence pilot vs Persistence and Majority baselines.
    - Executive verdict and reproducibility manifest.
    """
    try:
        return research_evaluation_service.get_research_evaluation()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to generate research evaluation: {str(exc)}")
