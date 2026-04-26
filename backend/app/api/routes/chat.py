"""
Chat route — Gemini-powered insurance advisor chatbot.
POST /api/chat
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.routes.auth import current_user
from app.core.gemini_chat import call_gemini_chat
from app.models import User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat")


# ── Request / Response schemas ─────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str            # "user" | "assistant"
    text: str


class ChatContext(BaseModel):
    recommended_policies: Optional[List[Dict[str, Any]]] = None
    user_context: Optional[Dict[str, Any]] = None


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []
    context: Optional[ChatContext] = None


class ChatResponse(BaseModel):
    reply: str


# ── Endpoint ───────────────────────────────────────────────────────────────────

@router.post("", response_model=ChatResponse)
async def chat(
    body: ChatRequest,
    user: User = Depends(current_user),
):
    """
    Send a user message to Gemini with full policy context.

    The context object contains:
    - recommended_policies: list of policy dicts with match_score, reasons, etc.
    - user_context: user profile fields (age, income, family_size, etc.)

    Gemini returns a natural-language response grounded in the policy data.
    """
    # Merge auth user data into user_context so Gemini always has the real profile
    ctx = (body.context.model_dump() if body.context else {}) or {}
    user_ctx = ctx.get("user_context") or {}
    prefs = user.preferences
    user_ctx.setdefault("age",           user.age)
    user_ctx.setdefault("income",        float(prefs.budget) if prefs and prefs.budget else None)
    user_ctx.setdefault("family_size",   prefs.dependents if prefs else None)
    user_ctx.setdefault("state",         user.state)
    user_ctx.setdefault("occupation",    user.occupation)
    user_ctx.setdefault("risk_appetite", user.risk_appetite)
    ctx["user_context"] = user_ctx

    history = [msg.model_dump() for msg in (body.history or [])]

    reply = call_gemini_chat(
        user_message=body.message,
        chat_history=history,
        context=ctx,
    )

    return ChatResponse(reply=reply)
