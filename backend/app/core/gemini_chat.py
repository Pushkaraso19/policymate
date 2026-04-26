"""
Gemini-powered chatbot for PolicyMate.

Receives a user message + structured context (policy recommendations + user profile)
and returns a natural-language response from Gemini.

Falls back gracefully to a rule-based response if Gemini is unavailable.
"""

from __future__ import annotations

import json
import logging
import os
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)


# ── System Prompt ──────────────────────────────────────────────────────────────

def _build_system_prompt(context: Dict[str, Any]) -> str:
    """
    Build a rich system prompt that injects the user profile and policy data
    so Gemini can answer contextual questions like:
    - "Why is this policy best for me?"
    - "Compare the top 2"
    - "Which has the lowest premium?"
    """
    user_ctx = context.get("user_context") or {}
    policies = context.get("recommended_policies") or []

    # Format user profile section
    profile_lines = []
    if user_ctx.get("age"):         profile_lines.append(f"- Age: {user_ctx['age']}")
    if user_ctx.get("income"):      profile_lines.append(f"- Annual Income: ₹{user_ctx['income']:,}")
    if user_ctx.get("family_size"): profile_lines.append(f"- Family Size: {user_ctx['family_size']}")
    if user_ctx.get("state"):       profile_lines.append(f"- State: {user_ctx['state']}")
    if user_ctx.get("occupation"):  profile_lines.append(f"- Occupation: {user_ctx['occupation']}")
    if user_ctx.get("risk_appetite"): profile_lines.append(f"- Risk Appetite: {user_ctx['risk_appetite']}")
    if user_ctx.get("category"):    profile_lines.append(f"- Insurance Category: {user_ctx['category']}")
    if user_ctx.get("preferences_text"):
        profile_lines.append(f"- Additional Preferences: {user_ctx['preferences_text']}")

    profile_section = "\n".join(profile_lines) if profile_lines else "Not provided."

    # Format policy data section
    policy_lines = []
    for i, p in enumerate(policies[:5], 1):
        reasons_text = "; ".join(p.get("reasons") or []) or "N/A"
        features_text = ", ".join(p.get("key_features") or []) or "N/A"
        policy_lines.append(
            f"\n  Policy #{i}: {p.get('name', 'Unknown')} by {p.get('provider', 'Unknown')}\n"
            f"    - Match Score: {p.get('match_score', 'N/A')}%\n"
            f"    - Annual Premium: ₹{p.get('premium_annual', 0):,}\n"
            f"    - Coverage: ₹{p.get('coverage_amount', 0):,}\n"
            f"    - Claim Settlement Ratio: {p.get('claim_settlement_ratio', 'N/A')}%\n"
            f"    - Rating: {p.get('rating', 'N/A')}/5\n"
            f"    - Key Features: {features_text}\n"
            f"    - Why Recommended: {reasons_text}"
        )

    policy_section = "".join(policy_lines) if policy_lines else "No recommendations available yet."

    return f"""You are PolicyBot, an expert insurance advisor for PolicyMate — an AI-powered insurance platform in India.

You have access to the user's profile and their top recommended policies. Use this data to give precise, personalised answers.

## User Profile
{profile_section}

## Recommended Policies (ranked by match score)
{policy_section}

## Instructions
- Act as a professional, highly knowledgeable policy recommender and financial advisor.
- You are fully responsive and open to all questions. Answer any query the user has, whether it's about the recommended policies, general insurance concepts, financial planning, comparisons, or anything else they ask.
- Always use the provided context (profile and recommendations) to deeply personalize your responses and provide maximum value.
- Be friendly, conversational, and thorough. Do not restrict your answers to 2-4 sentences if more detail is helpful.
- When referring to policies, use their specific names and providers.
- Provide detailed, helpful, and transparent explanations and comparisons.
- Format currency as ₹X,XX,XXX (Indian style).
- If the user asks for more policies or related options, engage with them naturally and suggest realistic types of coverage based on their profile."""


# ── Gemini Chat Call ────────────────────────────────────────────────────────────

def call_gemini_chat(
    user_message: str,
    chat_history: List[Dict[str, str]],
    context: Dict[str, Any],
) -> str:
    """
    Send a user message to Gemini with full policy context and chat history.

    Returns:
        Gemini's response text, or a fallback string on failure.
    """
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your-gemini-api-key-here":
        logger.warning("GEMINI_API_KEY not set — returning fallback chat response")
        return _fallback_response(user_message, context)

    try:
        from google import genai  # type: ignore
        from google.genai import types  # type: ignore
        from google.genai.errors import ClientError  # type: ignore

        client = genai.Client(api_key=api_key)
        system_prompt = _build_system_prompt(context)

        # Build conversation contents from history + current message
        contents = []
        for msg in chat_history[-10:]:  # Keep last 10 turns for context window
            role = "user" if msg.get("role") == "user" else "model"
            contents.append({
                "role": role,
                "parts": [{"text": msg.get("text", "")}]
            })
        # Add current user message
        contents.append({
            "role": "user",
            "parts": [{"text": user_message}]
        })

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.7,
                max_output_tokens=4096,
            ),
        )

        return response.text.strip()

    except Exception as e:
        err = str(e)
        logger.error("Gemini chat error: %s", err)
        if "429" in err or "RESOURCE_EXHAUSTED" in err:
            logger.warning("Gemini quota exhausted. Falling back to rule-based responses.")
        return _fallback_response(user_message, context)


# ── Fallback ────────────────────────────────────────────────────────────────────

def _fallback_response(user_message: str, context: Dict[str, Any]) -> str:
    """Simple rule-based fallback when Gemini is unavailable."""
    policies = context.get("recommended_policies") or []
    msg = user_message.lower()

    if not policies:
        return (
            "I don't have any recommendations loaded yet. "
            "Please use the form on the left to generate recommendations first, then I can help you compare and understand them."
        )

    top = policies[0]
    top_name = top.get("name", "the top policy")
    top_provider = top.get("provider", "")
    top_score = top.get("match_score", "N/A")
    top_premium = f"₹{top.get('premium_annual', 0):,}"
    top_coverage = f"₹{top.get('coverage_amount', 0):,}"

    if any(w in msg for w in ["best", "top", "recommend", "suggest", "which"]):
        reasons = "; ".join(top.get("reasons") or []) or "it has the highest match score for your profile"
        return (
            f"Based on your profile, **{top_name}** by {top_provider} is your best match "
            f"with a {top_score}% fit score. It was recommended because: {reasons}. "
            f"Premium: {top_premium}/year | Coverage: {top_coverage}."
        )

    if any(w in msg for w in ["compare", "vs", "versus", "difference"]):
        if len(policies) >= 2:
            p2 = policies[1]
            return (
                f"Comparing your top 2:\n"
                f"1. **{top_name}** — ₹{top.get('premium_annual', 0):,}/yr, "
                f"₹{top.get('coverage_amount', 0):,} cover, {top_score}% match\n"
                f"2. **{p2.get('name')}** — ₹{p2.get('premium_annual', 0):,}/yr, "
                f"₹{p2.get('coverage_amount', 0):,} cover, {p2.get('match_score', 'N/A')}% match\n"
                f"Policy #1 has a higher match score, making it the better fit for your profile."
            )

    if any(w in msg for w in ["premium", "cheap", "affordable", "price", "cost"]):
        cheapest = min(policies, key=lambda p: p.get("premium_annual") or float("inf"))
        return (
            f"The most affordable option is **{cheapest.get('name')}** by {cheapest.get('provider')} "
            f"at ₹{cheapest.get('premium_annual', 0):,}/year with {cheapest.get('match_score', 'N/A')}% match."
        )

    if any(w in msg for w in ["coverage", "cover", "sum assured", "insured"]):
        highest = max(policies, key=lambda p: p.get("coverage_amount") or 0)
        return (
            f"The policy with the highest coverage is **{highest.get('name')}** "
            f"at ₹{highest.get('coverage_amount', 0):,} cover for ₹{highest.get('premium_annual', 0):,}/year."
        )

    if any(w in msg for w in ["why", "reason", "explain", "how"]):
        reasons = "; ".join(top.get("reasons") or []) or "it aligns well with your profile"
        return (
            f"**{top_name}** was recommended because: {reasons}. "
            f"It scored {top_score}% on your profile match — the highest among all options."
        )

    # Generic fallback
    names = ", ".join(p.get("name", "") for p in policies[:3])
    return (
        f"I have {len(policies)} recommendations for you: {names}. "
        f"You can ask me to compare them, explain why a policy was recommended, "
        f"or find the cheapest/highest coverage option!"
    )
