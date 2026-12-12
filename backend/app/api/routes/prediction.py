from typing import List
from fastapi import APIRouter, HTTPException

from backend.app.schemas.prediction_schema import (
    ModelInfoItem,
    RetrospectivePredictionRequest,
    RetrospectivePredictionResponse,
)
from backend.app.services.prediction_service import prediction_service

router = APIRouter(prefix="/prediction", tags=["Prediction Lab"])


@router.get("/models", response_model=List[ModelInfoItem])
def get_prediction_models():
    """
    Return catalog of available models, separating the interactive retrospective
    injury severity classifier from the exploratory prospective next-day occurrence pilot.
    """
    return prediction_service.get_models_catalog()


@router.post("/predict", response_model=RetrospectivePredictionResponse)
def predict_injury_severity(
    req: RetrospectivePredictionRequest,
    model_id: str = "rf_retrospective_osm",
):
    """
    Execute real model inference using the serialized Random Forest pipeline.
    Calculates genuine class probability, calibrated decision threshold comparison,
    and SHAP-grounded contributing factors.
    """
    if model_id != "rf_retrospective_osm":
        raise HTTPException(
            status_code=400,
            detail=(
                f"Model '{model_id}' is not enabled for interactive live predictions. "
                "Only 'rf_retrospective_osm' is currently validated for interactive inference."
            ),
        )
    try:
        return prediction_service.predict_retrospective_injury(req)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Model prediction failed: {str(exc)}")

