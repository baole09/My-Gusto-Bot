"""Configuration settings for GustoBot AI backend."""

from pydantic_settings import BaseSettings
from functools import lru_cache
from pathlib import Path


BACKEND_ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = BACKEND_ROOT / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Google Gemini API (supports both old and new key names)
    google_api_key: str = ""
    gemini_api_key: str = ""
    google_genai_api_key: str = ""
    google_genai_api_key_2: str = ""
    google_genai_api_key_3: str = ""
    google_genai_api_key_4: str = ""
    google_genai_api_key_5: str = ""
    gemini_api_key_2: str = ""
    gemini_api_key_3: str = ""
    gemini_api_key_4: str = ""
    gemini_api_key_5: str = ""
    gemini_model: str = "gemini-2.5-flash-lite"

    # OpenAI API
    openai_api_key: str = ""
    openai_api_key_2: str = ""
    openai_api_key_3: str = ""
    openai_api_key_4: str = ""
    openai_api_key_5: str = ""
    primary_ai_provider: str = "gemini"

    # Replicate API (for image transformation)
    replicate_api_token: str = ""

    # Firebase
    firebase_credentials_path: str = "./firebase-credentials.json"

    # Environment
    environment: str = "development"

    # Server
    host: str = "0.0.0.0"
    port: int = 8000

    class Config:
        env_file = str(ENV_FILE)
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    """Get application settings (cached)."""
    return Settings()
