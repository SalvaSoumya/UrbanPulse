from fastapi import APIRouter

from backend.app.api.routes import alerts, analytics, assistant, data_sources, health, ingestion, integration, network, prediction, spatial

api_router = APIRouter()

api_router.include_router(data_sources.router)
api_router.include_router(analytics.router)
api_router.include_router(ingestion.router)
api_router.include_router(health.router)
api_router.include_router(spatial.router)
api_router.include_router(integration.router)
api_router.include_router(prediction.router)
api_router.include_router(alerts.router)
api_router.include_router(network.router)
api_router.include_router(assistant.router)

