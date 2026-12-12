from pathlib import Path
from dotenv import load_dotenv

# Ensure environment variables from .env are loaded first before any app modules
_PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(_PROJECT_ROOT / ".env", override=True)

from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.router import api_router
from backend.app.core.config import settings
from backend.app.services.crash_service import crash_service

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Preload and verify crash analytics dataset during startup
    try:
        crash_service.get_overview_metrics()
        logger.info("UrbanPulse crash analytics preloaded successfully.")
    except Exception as exc:
        logger.warning(f"Could not preload crash analytics at startup: {exc}")

    # Warm up local Ollama model in background so first user request is instant
    try:
        from urbanpulse.agents.llm_reasoning_agent import LLMReasoningAgent
        LLMReasoningAgent().preload_model()
        logger.info("Triggered Ollama background preload (keep_alive: 60m) - ready.")
    except Exception as exc:
        logger.warning(f"Could not trigger Ollama preload at startup: {exc}")
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=settings.DESCRIPTION,
    version=settings.VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")


@app.get("/")
def root():
    return {
        "project": "UrbanPulse",
        "status": "running",
        "message": "Urban risk analytics API is ready",
        "version": settings.VERSION,
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
