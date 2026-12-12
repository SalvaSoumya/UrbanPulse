from pathlib import Path
import os
from typing import List
from dotenv import load_dotenv

# Resolve project root (3 levels up from backend/app/core) and load .env
_PROJECT_ROOT = Path(__file__).resolve().parents[3]
load_dotenv(_PROJECT_ROOT / ".env", override=True)


class Settings:
    PROJECT_NAME: str = "UrbanPulse API"
    VERSION: str = "0.1.0"
    DESCRIPTION: str = "Agent-Assisted Cross-Domain Explainable Urban Risk Analytics Framework"
    
    # Path resolution: root is 3 levels up from backend/app/core
    PROJECT_ROOT: Path = Path(__file__).resolve().parents[3]
    DATA_DIR: Path = PROJECT_ROOT / "data"
    REPORTS_DIR: Path = PROJECT_ROOT / "reports"
    MODELS_DIR: Path = PROJECT_ROOT / "models"
    EXPERIMENTS_DIR: Path = PROJECT_ROOT / "experiments"
    
    # CORS origins for local Vite dev server
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    
    # Socrata Chicago Traffic Crashes live API endpoint
    LIVE_CRASH_URL: str = "https://data.cityofchicago.org/resource/85ca-t3if.json"
    LIVE_CACHE_TTL_SECONDS: int = 60
    LIVE_REQUEST_TIMEOUT: int = 12
    
    # Processed datasets
    CLEAN_CRASHES_PATH: Path = DATA_DIR / "processed" / "chicago_crashes_clean.csv"
    SPATIAL_CRASHES_PATH: Path = DATA_DIR / "processed" / "chicago_crashes_spatial_ready.csv"
    WEATHER_PM25_CRASHES_PATH: Path = DATA_DIR / "processed" / "chicago_crashes_weather_pm25.csv"
    OSM_FEATURES_CRASHES_PATH: Path = DATA_DIR / "processed" / "chicago_crashes_with_osm_features.csv"

    # Ollama & LangGraph local reasoning configuration
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "qwen2.5:latest")
    OLLAMA_TIMEOUT_SECONDS: int = int(os.getenv("OLLAMA_TIMEOUT_SECONDS", "45"))
    OLLAMA_ENABLED: bool = os.getenv("OLLAMA_ENABLED", "true").lower() in ("true", "1", "yes")


settings = Settings()
