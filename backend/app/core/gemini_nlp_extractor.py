"""
Gemini-powered NLP constraint extractor for PolicyMate.

Converts any free-text user preference into a structured constraint schema
that the recommendation engine can apply deterministically.

Falls back to empty constraints on any error — never breaks recommendations.
"""

from __future__ import annotations

import json
import logging
import os
import re
from functools import lru_cache
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv  # type: ignore

# Load variables from backend/.env so GEMINI_API_KEY is available
load_dotenv()

logger = logging.getLogger(__name__)

# ── Schema constants ──────────────────────────────────────────────────────────

_VALID_BUDGET     = {"low", "medium", "high"}
_VALID_COVERAGE   = {"low", "medium", "high"}
_VALID_RISK       = {"low", "medium", "high"}
_VALID_TARGET     = {"self", "family"}
_VALID_PRIORITIES = {"low_premium", "high_coverage", "high_returns", "low_risk", "tax_saving", "family_cover", "safe_insurer", "balanced"}

_LOW_BUDGET_KEYWORDS = ("cheap", "affordable", "low premium", "budget")
_HIGH_BUDGET_KEYWORDS = ("premium", "best plan", "high-end", "top plan")
_HIGH_COVERAGE_KEYWORDS = ("high coverage", "maximum coverage", "max coverage")
_LOW_COVERAGE_KEYWORDS = ("low coverage", "basic coverage", "minimum coverage")

_KEYWORD_TO_SIGNAL = {
    "cheap": "low_budget",
    "affordable": "low_budget",
    "low premium": "low_budget",
    "high coverage": "coverage_high",
    "max coverage": "coverage_high",
    "maximum coverage": "coverage_high",
    "low coverage": "coverage_low",
    "basic coverage": "coverage_low",
}


def _empty_constraints() -> Dict[str, Any]:
    return {
        "constraints": {
            "budget_preference":  None,
            "budget_amount":      None,
            "coverage_preference": None,
            "coverage_amount":    None,
            "risk_preference":    None,
            "target_user":        None,
            "company_preferences": {
                "include": [],
                "exclude": [],
            },
        },
        "priorities": [],
    }


def normalize_nlp_text(text: str) -> str:
    """Normalize user text for robust NLP parsing."""
    normalized = (text or "").lower()
    normalized = normalized.replace("₹", " ")
    normalized = normalized.replace(",", "")
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return normalized


def _expand_numeric_amount(value: str, unit: Optional[str]) -> float:
    amount = float(value)
    unit_lower = (unit or "").strip().lower()
    if unit_lower == "k":
        amount *= 1000
    elif unit_lower in ("lakh", "lac"):
        amount *= 100000
    return amount


def _dedupe_preserve(values: List[str]) -> List[str]:
    seen = set()
    output: List[str] = []
    for raw in values:
        value = str(raw).strip()
        if not value:
            continue
        key = value.lower()
        if key in seen:
            continue
        seen.add(key)
        output.append(value)
    return output


def _split_provider_candidates(raw: str) -> List[str]:
    cleaned = raw.strip(" .,:;-")
    if not cleaned:
        return []

    chunks = re.split(r"\b(?:and|or|with)\b|,", cleaned, flags=re.IGNORECASE)
    providers: List[str] = []
    for chunk in chunks:
        name = re.sub(r"[^a-zA-Z0-9&\-\s]", "", chunk).strip()
        if name:
            providers.append(name.upper())
    return providers


def _extract_providers(text: str, patterns: List[str]) -> List[str]:
    providers: List[str] = []
    for pattern in patterns:
        for match in re.finditer(pattern, text, flags=re.IGNORECASE):
            group = match.group(1)
            providers.extend(_split_provider_candidates(group))
    return _dedupe_preserve(providers)


# ── Gemini prompt ─────────────────────────────────────────────────────────────

_SYSTEM_PROMPT = """\
You are an AI system that extracts structured insurance preferences.

Convert the following user query into JSON.

Rules:
- Return ONLY valid JSON — no markdown, no explanation, no code fences.
- Do NOT hallucinate values that are not mentioned.
- If something is not mentioned, use null or an empty list.
- company_preferences.exclude should contain company/brand names the user wants to avoid.
- company_preferences.include should contain company/brand names the user specifically wants.
- priorities is a list chosen from: low_premium, high_coverage, high_returns, low_risk, tax_saving, family_cover, safe_insurer, balanced.
- If the user specifies an exact budget or coverage amount (e.g. 2k, 5 lakhs, 10000), convert it to a plain number (e.g. 2000, 500000) in budget_amount or coverage_amount.

Schema:
{
  "constraints": {
    "budget_preference":   null,
    "budget_amount":       null,
    "coverage_preference": null,
    "coverage_amount":     null,
    "risk_preference":     null,
    "target_user":         null,
    "company_preferences": {
      "include": [],
      "exclude": []
    }
  },
  "priorities": []
}
"""


def _build_prompt(user_input: str) -> str:
    return f'{_SYSTEM_PROMPT}\n\nUser Query:\n"{user_input}"'


# ── Validation ────────────────────────────────────────────────────────────────

def _validate_and_clean(raw: Dict[str, Any]) -> Dict[str, Any]:
    """Validate each field strictly; replace invalid values with safe defaults."""
    result = _empty_constraints()

    constraints = raw.get("constraints") or {}
    if not isinstance(constraints, dict):
        return result

    def _pick(val: Any, valid_set: set) -> Optional[str]:
        if isinstance(val, str) and val.lower() in valid_set:
            return val.lower()
        return None

    def _clean_str_list(lst: Any) -> List[str]:
        if not isinstance(lst, list):
            return []
        return [str(v).strip() for v in lst if v and str(v).strip()]

    def _pick_num(val: Any) -> Optional[float]:
        try:
            return float(val) if val is not None else None
        except (TypeError, ValueError):
            return None

    result["constraints"]["budget_preference"]   = _pick(constraints.get("budget_preference"),   _VALID_BUDGET)
    result["constraints"]["budget_amount"]       = _pick_num(constraints.get("budget_amount"))
    result["constraints"]["coverage_preference"] = _pick(constraints.get("coverage_preference"),  _VALID_COVERAGE)
    result["constraints"]["coverage_amount"]     = _pick_num(constraints.get("coverage_amount"))
    result["constraints"]["risk_preference"]     = _pick(constraints.get("risk_preference"),      _VALID_RISK)
    result["constraints"]["target_user"]         = _pick(constraints.get("target_user"),          _VALID_TARGET)

    company_prefs = constraints.get("company_preferences") or {}
    if isinstance(company_prefs, dict):
        result["constraints"]["company_preferences"]["include"] = _clean_str_list(company_prefs.get("include"))
        result["constraints"]["company_preferences"]["exclude"] = _clean_str_list(company_prefs.get("exclude"))

    raw_priorities = raw.get("priorities") or []
    result["priorities"] = [
        p.lower() for p in _clean_str_list(raw_priorities) if p.lower() in _VALID_PRIORITIES
    ]

    return result


# ── Gemini call ───────────────────────────────────────────────────────────────

def _call_gemini(text: str) -> Dict[str, Any]:
    """Call Gemini API and return parsed structured constraints."""
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your-gemini-api-key-here":
        logger.warning(
            "GEMINI_API_KEY not set in .env — skipping Gemini NLP extraction. "
            "Add your key from https://aistudio.google.com/app/apikey"
        )
        return _empty_constraints()

    from google import genai  # type: ignore  (google-genai package)
    from google.genai import types  # type: ignore
    from google.genai.errors import ClientError  # type: ignore

    client = genai.Client(api_key=api_key)

    prompt = _build_prompt(text)

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.1,
                max_output_tokens=512,
                response_mime_type="application/json",
            ),
        )
    except ClientError as e:
        if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
            logger.warning("Gemini quota exhausted — skipping NLP extraction this request")
        else:
            logger.warning("Gemini API error: %s", e)
        return _empty_constraints()

    raw_text = response.text.strip()

    # Strip markdown fences defensively in case they appear anyway
    raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text, flags=re.IGNORECASE)
    raw_text = re.sub(r"\s*```$", "", raw_text)

    data = json.loads(raw_text)
    return _validate_and_clean(data)


# ── Public API ────────────────────────────────────────────────────────────────

def extract_nlp_constraints(text: str) -> Dict[str, Any]:
    """
    Extract structured constraints from free-text using Gemini.

    Returns the canonical schema (see _empty_constraints) on any failure —
    callers never need to handle exceptions.
    """
    cleaned = (text or "").strip()
    if not cleaned:
        return _empty_constraints()

    try:
        result = _call_gemini(cleaned)
        logger.info("Gemini NLP extracted: %s", result)
        return result
    except Exception as exc:
        logger.warning("Gemini NLP extraction failed (%s); using empty constraints", exc)
        return _empty_constraints()


def has_meaningful_constraints(data: Optional[Dict[str, Any]]) -> bool:
    """Return True when constraint payload has actionable values."""
    if not data or not isinstance(data, dict):
        return False

    constraints = data.get("constraints")
    if isinstance(constraints, dict):
        company_prefs = constraints.get("company_preferences") or {}
        include = company_prefs.get("include") if isinstance(company_prefs, dict) else []
        exclude = company_prefs.get("exclude") if isinstance(company_prefs, dict) else []

        has_scalar = any(
            constraints.get(key) not in (None, "")
            for key in (
                "budget_preference",
                "budget_amount",
                "coverage_preference",
                "coverage_amount",
                "risk_preference",
                "target_user",
            )
        )
        has_company = bool(include or exclude)
    else:
        has_scalar = False
        has_company = False

    priorities = data.get("priorities") or []
    has_priorities = isinstance(priorities, list) and len(priorities) > 0

    return has_scalar or has_company or has_priorities


def extract_basic_constraints(text: str) -> Dict[str, Any]:
    """Deterministic fallback NLP extraction that does not depend on Gemini."""
    result = _empty_constraints()
    cleaned = normalize_nlp_text(text)
    if not cleaned:
        result.update(
            {
                "budget_amount": None,
                "budget_type": None,
                "coverage_preference": None,
                "low_budget": False,
                "high_budget": False,
                "exclude_provider": [],
                "include_provider": [],
                "priority": {},
            }
        )
        return result

    budget_amount: Optional[float] = None
    budget_type: Optional[str] = None

    # under/below/max pattern has priority
    bounded_budget = re.search(r"(?:under|below|max)\s*(\d+)\s*(k|lakh|lac)?", cleaned)
    if bounded_budget:
        budget_amount = _expand_numeric_amount(bounded_budget.group(1), bounded_budget.group(2))
        budget_type = "max"
    else:
        explicit_budget = re.search(r"budget\s*(?:is|=)?\s*(\d+)\s*(k|lakh|lac)?", cleaned)
        if explicit_budget:
            budget_amount = _expand_numeric_amount(explicit_budget.group(1), explicit_budget.group(2))
            budget_type = "approx"
        else:
            generic_budget = re.search(r"(\d+)\s*(k|lakh|lac)", cleaned)
            if generic_budget:
                budget_amount = _expand_numeric_amount(generic_budget.group(1), generic_budget.group(2))
                budget_type = "approx"
            else:
                raw_number = re.search(r"(?:budget|premium|under|below|max)?\s*(\d{3,})", cleaned)
                if raw_number:
                    budget_amount = float(raw_number.group(1))
                    budget_type = "approx"

    if budget_amount is not None:
        result["constraints"]["budget_amount"] = float(budget_amount)

    if any(token in cleaned for token in _LOW_BUDGET_KEYWORDS):
        result["constraints"]["budget_preference"] = "low"
        if "low_premium" not in result["priorities"]:
            result["priorities"].append("low_premium")

    if any(token in cleaned for token in _HIGH_BUDGET_KEYWORDS):
        if result["constraints"].get("budget_preference") is None:
            result["constraints"]["budget_preference"] = "high"

    if any(token in cleaned for token in _HIGH_COVERAGE_KEYWORDS):
        result["constraints"]["coverage_preference"] = "high"
        if "high_coverage" not in result["priorities"]:
            result["priorities"].append("high_coverage")
    elif any(token in cleaned for token in _LOW_COVERAGE_KEYWORDS):
        result["constraints"]["coverage_preference"] = "low"

    exclude_providers = _extract_providers(
        cleaned,
        patterns=[
            r"not\s+from\s+([a-z0-9&\-\s,]+?)(?:[\.;]|$)",
            r"except\s+([a-z0-9&\-\s,]+?)(?:[\.;]|$)",
            r"avoid\s+([a-z0-9&\-\s,]+?)(?:[\.;]|$)",
        ],
    )
    include_providers = _extract_providers(
        cleaned,
        patterns=[
            r"only\s+from\s+([a-z0-9&\-\s,]+?)(?:[\.;]|$)",
            r"only\s+([a-z0-9&\-\s,]+?)(?:[\.;]|$)",
            r"include\s+([a-z0-9&\-\s,]+?)(?:[\.;]|$)",
            r"prefer\s+([a-z0-9&\-\s,]+?)(?:[\.;]|$)",
        ],
    )

    if exclude_providers:
        result["constraints"]["company_preferences"]["exclude"] = exclude_providers
    if include_providers:
        result["constraints"]["company_preferences"]["include"] = include_providers

    low_budget = result["constraints"].get("budget_preference") == "low"
    high_budget = result["constraints"].get("budget_preference") == "high"

    signal_hits = []
    for keyword, signal in _KEYWORD_TO_SIGNAL.items():
        if keyword in cleaned:
            signal_hits.append(signal)

    priority: Dict[str, float] = {}
    if low_budget or high_budget or budget_amount is not None:
        priority["budget"] = 1.0
    if result["constraints"].get("coverage_preference") is not None:
        priority["coverage"] = 0.8

    result.update(
        {
            "budget_amount": int(budget_amount) if budget_amount is not None else None,
            "budget_type": budget_type,
            "coverage_preference": result["constraints"].get("coverage_preference"),
            "low_budget": bool(low_budget),
            "high_budget": bool(high_budget),
            "exclude_provider": result["constraints"]["company_preferences"].get("exclude", []),
            "include_provider": result["constraints"]["company_preferences"].get("include", []),
            "priority": priority,
            "signals": _dedupe_preserve(signal_hits),
        }
    )

    return result


def merge_constraint_outputs(
    basic_constraints: Optional[Dict[str, Any]],
    gemini_constraints: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Merge rule-based + Gemini outputs into a single canonical constraint payload."""
    basic_constraints = basic_constraints or extract_basic_constraints("")
    gemini_constraints = gemini_constraints or _empty_constraints()

    result = _empty_constraints()
    result.update(
        {
            "budget_amount": None,
            "budget_type": None,
            "coverage_preference": None,
            "low_budget": False,
            "high_budget": False,
            "exclude_provider": [],
            "include_provider": [],
            "priority": {},
        }
    )

    basic_cons = basic_constraints.get("constraints") or {}
    gem_cons = gemini_constraints.get("constraints") or {}

    for key in (
        "budget_preference",
        "budget_amount",
        "coverage_preference",
        "coverage_amount",
        "risk_preference",
        "target_user",
    ):
        if gem_cons.get(key) not in (None, ""):
            result["constraints"][key] = gem_cons.get(key)
        elif basic_cons.get(key) not in (None, ""):
            result["constraints"][key] = basic_cons.get(key)

    basic_company = basic_cons.get("company_preferences") or {}
    gem_company = gem_cons.get("company_preferences") or {}
    result["constraints"]["company_preferences"]["include"] = _dedupe_preserve(
        [
            *(gem_company.get("include") or []),
            *(basic_company.get("include") or []),
        ]
    )
    result["constraints"]["company_preferences"]["exclude"] = _dedupe_preserve(
        [
            *(gem_company.get("exclude") or []),
            *(basic_company.get("exclude") or []),
        ]
    )

    basic_priorities = basic_constraints.get("priorities") or []
    gemini_priorities = gemini_constraints.get("priorities") or []
    result["priorities"] = _dedupe_preserve([*gemini_priorities, *basic_priorities])

    result["budget_amount"] = (
        int(result["constraints"]["budget_amount"]) if result["constraints"].get("budget_amount") is not None else None
    )
    result["budget_type"] = basic_constraints.get("budget_type")
    result["coverage_preference"] = result["constraints"].get("coverage_preference")

    basic_low = bool(basic_constraints.get("low_budget"))
    basic_high = bool(basic_constraints.get("high_budget"))
    result["low_budget"] = basic_low or result["constraints"].get("budget_preference") == "low"
    result["high_budget"] = basic_high or result["constraints"].get("budget_preference") == "high"
    result["exclude_provider"] = result["constraints"]["company_preferences"].get("exclude", [])
    result["include_provider"] = result["constraints"]["company_preferences"].get("include", [])

    priority: Dict[str, float] = {}
    basic_priority = basic_constraints.get("priority") or {}
    if isinstance(basic_priority, dict):
        for key, value in basic_priority.items():
            try:
                priority[str(key)] = float(value)
            except (TypeError, ValueError):
                continue

    if result["constraints"].get("budget_amount") is not None or result["low_budget"] or result["high_budget"]:
        priority["budget"] = max(priority.get("budget", 0.0), 1.0)
    if result["constraints"].get("coverage_preference") is not None:
        priority["coverage"] = max(priority.get("coverage", 0.0), 0.8)

    result["priority"] = priority

    return result


def constraints_to_human_reasons(data: Dict[str, Any]) -> List[str]:
    """
    Convert extracted constraints to human-readable reason strings
    suitable for the policy card 'Why this policy?' section.
    """
    reasons: List[str] = []
    c = (data.get("constraints") or {})

    if c.get("budget_preference") == "low":
        reasons.append("Prioritised affordable premium based on your preference")
    elif c.get("budget_preference") == "high":
        reasons.append("Matched premium-tier policy as per your preference")

    if c.get("coverage_preference") == "high":
        reasons.append("Selected for high coverage as you requested")
    elif c.get("coverage_preference") == "low":
        reasons.append("Selected lightweight coverage as requested")

    if c.get("risk_preference") == "low":
        reasons.append("Favoured safe, reliable insurer based on your input")

    if c.get("target_user") == "family":
        reasons.append("Optimised for family coverage as you specified")

    inc = c.get("company_preferences", {}).get("include", [])
    if inc:
        reasons.append(f"Preferred insurer matches your preference: {', '.join(inc)}")

    priorities = data.get("priorities") or []
    if "high_returns" in priorities:
        reasons.append("Ranked for return potential as per your query")
    if "tax_saving" in priorities:
        reasons.append("Includes tax-saving benefit aligned with your goal")

    return reasons

def generate_policy_explanations(
    user_profile: Dict[str, Any],
    custom_text: str,
    top_policies: List[Dict[str, Any]],
    selected_type: Optional[str] = None
) -> Dict[int, Dict[str, Any]]:
    """
    Pass all top policies to Gemini once and return unique, policy-specific explanations.
    Returns a mapping of policy_id -> { "reasons": List[str], "score_adjustment": float }
    """
    if not top_policies:
        return {}

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your-gemini-api-key-here":
        return {}

    from google import genai
    from google.genai import types
    from google.genai.errors import ClientError

    client = genai.Client(api_key=api_key)

    average_premium = None
    average_coverage = None
    average_csr = None
    average_rating = None
    if top_policies:
        numeric_premiums = [float(p.get("premium_annual") or 0) for p in top_policies if p.get("premium_annual") is not None]
        numeric_coverages = [float(p.get("coverage_amount") or 0) for p in top_policies if p.get("coverage_amount") is not None]
        numeric_csrs = [float(p.get("claim_settlement_ratio") or 0) for p in top_policies if p.get("claim_settlement_ratio") is not None]
        numeric_ratings = [float(p.get("rating") or 0) for p in top_policies if p.get("rating") is not None]
        if numeric_premiums:
            average_premium = round(sum(numeric_premiums) / len(numeric_premiums), 2)
        if numeric_coverages:
            average_coverage = round(sum(numeric_coverages) / len(numeric_coverages), 2)
        if numeric_csrs:
            average_csr = round(sum(numeric_csrs) / len(numeric_csrs), 2)
        if numeric_ratings:
            average_rating = round(sum(numeric_ratings) / len(numeric_ratings), 2)

    policies_payload = []
    for p in top_policies:
        policies_payload.append(
            {
                "policy_id": p["id"],
                "name": p["name"],
                "provider": p["provider"],
                "premium_annual": p.get("premium_annual"),
                "premium_monthly": p.get("premium_monthly"),
                "coverage_amount": p.get("coverage_amount"),
                "claim_settlement_ratio": p.get("claim_settlement_ratio"),
                "rating": p.get("rating"),
                "key_features": p.get("key_features", []),
                "rank_hint": p.get("rank"),
            }
        )

    prompt = (
        "You are an AI system generating strict policy-specific explanations for insurance recommendations.\n"
        "You will receive multiple policies. Compare policies and highlight what makes EACH one different.\n"
        "Return STRICT JSON only. No markdown, no commentary, no code fences.\n\n"
        f"User profile:\n{json.dumps(user_profile, indent=2)}\n\n"
        f"Selected insurance type: {selected_type or 'All Types'}\n"
        f"User query / preference text: {custom_text or ''}\n\n"
        f"Comparison context averages:\n{json.dumps({
            'premium_annual': average_premium,
            'coverage_amount': average_coverage,
            'claim_settlement_ratio': average_csr,
            'rating': average_rating,
        }, indent=2)}\n\n"
        f"Policies to compare:\n{json.dumps(policies_payload, indent=2)}\n\n"
        "Rules:\n"
        "- Each policy must have UNIQUE reasons.\n"
        "- Do NOT repeat phrases across policies.\n"
        "- Each reason must reference policy-specific attributes.\n"
        "- Use differences between policies.\n"
        "- Mention premium, coverage, csr, rating, or features when relevant.\n"
        "- Do not give global reasons that apply to every policy.\n\n"
        "Output format:\n"
        "[\n"
        "  {\n"
        "    \"policy_id\": 1,\n"
        "    \"reasons\": [\"...\", \"...\", \"...\"]\n"
        "  }\n"
        "]"
    )

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.3,
                max_output_tokens=2048,
                response_mime_type="application/json",
            ),
        )
        raw_text = response.text.strip()
        raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text, flags=re.IGNORECASE)
        raw_text = re.sub(r"\s*```$", "", raw_text)
        
        data = json.loads(raw_text)

        result = {}
        if isinstance(data, list):
            for item in data:
                pid = item.get("policy_id")
                reasons = item.get("reasons", [])
                if pid is None:
                    continue
                if not isinstance(reasons, list):
                    reasons = []
                clean_reasons = []
                for reason in reasons:
                    if reason is None:
                        continue
                    text = str(reason).strip()
                    if text:
                        clean_reasons.append(text)
                result[int(pid)] = {
                    "reasons": list(dict.fromkeys(clean_reasons)),
                    "score_adjustment": 0.0,
                }
        return result
    except ClientError as e:
        if "429" in str(e) or "RESOURCE_EXHAUSTED" in str(e):
            logger.warning("Gemini quota exhausted while generating personalized reasons.")
        else:
            logger.warning("Gemini API error during personalized reasons: %s", e)
        return {}
    except Exception as e:
        logger.warning(f"Failed to generate AI policy explanations: {e}")
        return {}
