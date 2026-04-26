import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware

from app.api.routes.auth import router as auth_router
from app.api.routes.comparisons import (
    compare_router,
    comparisons_router as comparison_router,
    save_router,
)
from app.api.routes.policies import categories_router, router as policy_router
from app.api.routes.profile import dashboard_router, router as profile_router
from app.api.routes.recommendations import ai_router, router as recommendation_router
from app.api.routes.chat import router as chat_router

ROOT_DIR = Path(__file__).resolve().parents[1]
load_dotenv(ROOT_DIR / ".env")

app = FastAPI(
    title="PolicyMate API",
    description="AI-driven insurance recommendation platform",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get(
        "CORS_ORIGINS",
        "http://localhost:5173,http://localhost:3000",
    ).split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers requested by name.
app.include_router(auth_router, prefix="/api")
app.include_router(policy_router, prefix="/api")
app.include_router(recommendation_router, prefix="/api")
app.include_router(comparison_router, prefix="/api")
app.include_router(profile_router, prefix="/api")

# Additional modular routers to preserve full API surface.
app.include_router(dashboard_router, prefix="/api")
app.include_router(categories_router, prefix="/api")
app.include_router(ai_router, prefix="/api")
app.include_router(compare_router, prefix="/api")
app.include_router(save_router, prefix="/api")
app.include_router(chat_router, prefix="/api")


@app.get("/")
async def root():
    return {
        "message": "PolicyMate API v3.0",
        "docs": "/docs",
    }
