"""Main FastAPI application for GustoBot AI Backend."""

import sys
import os
from pathlib import Path

# Add current directory to path for imports
current_dir = Path(__file__).resolve().parent
sys.path.insert(0, str(current_dir))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.api.chat import router as chat_router
from src.config import get_settings
from src.ai.openai_genkit_equivalent import get_runtime_info

# Initialize settings
settings = get_settings()

# Create FastAPI app
app = FastAPI(
    title="GustoBot AI Backend",
    description="Python backend for GustoBot chatbot - Vietnamese cuisine & fashion expert",
    version="1.0.0",
)

# Add CORS middleware to allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:9002", "http://localhost:3000", "*"],  # Adjust for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(chat_router)


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    ai_runtime = get_runtime_info()
    firebase_path = Path(settings.firebase_credentials_path)
    if not firebase_path.is_absolute():
        firebase_path = current_dir / firebase_path

    return {
        "status": "ok",
        "service": "GustoBot API",
        "environment": settings.environment,
        "ai": ai_runtime,
        "firebase": {
            "credentials_path": str(firebase_path),
            "credentials_found": firebase_path.exists(),
        },
    }


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "GustoBot AI Backend",
        "version": "1.0.0",
        "endpoints": {
            "health": "/health",
            "chat": "/api/chat",
        },
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.environment == "development",
    )
