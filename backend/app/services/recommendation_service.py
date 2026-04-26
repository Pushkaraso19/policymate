from datetime import datetime, timezone
import logging
from typing import Any, Dict, List, Optional

from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.core.recommendation_engine import RecommendationEngine
from app.models import (
    InsuranceCategory,
    InsuranceCompany,
    InsurancePolicy,
    InsuranceType,
    RecommendationHistory,
    RecommendationLog,
    User,
)

logger = logging.getLogger(__name__)


def _safe_float(value: Any) -> Optional[float]:
    try:
        if value in (None, ""):
            return None
        return float(value)
    except (TypeError, ValueError):
        return None


def _to_float(value: Any) -> Optional[float]:
    try:
        return float(value) if value not in (None, "", 0) else None
    except (TypeError, ValueError):
        return None




def _context_policy_candidates(db: Session, metadata: Dict[str, Any], category_slug_map: Dict[str, str], policy_to_dict_fn):
    policy_ids = set()
    for raw_id in metadata.get("recommended_policy_ids") or []:
        try:
            policy_ids.add(int(raw_id))
        except (TypeError, ValueError):
            continue

    metadata_policies = metadata.get("recommended_policies") or []
    for entry in metadata_policies:
        if not isinstance(entry, dict):
            continue
        try:
            if entry.get("id") is not None:
                policy_ids.add(int(entry.get("id")))
        except (TypeError, ValueError):
            continue

    candidates: List[Dict[str, Any]] = []
    if policy_ids:
        rows = db.query(InsurancePolicy).filter(InsurancePolicy.id.in_(list(policy_ids))).all()
        by_id = {row.id: row for row in rows}
        for pid in policy_ids:
            row = by_id.get(pid)
            if row:
                candidates.append(policy_to_dict_fn(row, category_slug_map=category_slug_map))

    if not candidates:
        for entry in metadata_policies:
            if isinstance(entry, dict):
                candidates.append(entry)

    return candidates


def build_contextual_chat_response(
    db: Session,
    query: str,
    metadata: Dict[str, Any],
    user: User,
    category_slug_map: Dict[str, str],
    policy_to_dict_fn,
) -> Optional[Dict[str, Any]]:
    candidates = _context_policy_candidates(
        db=db,
        metadata=metadata,
        category_slug_map=category_slug_map,
        policy_to_dict_fn=policy_to_dict_fn,
    )
    if not candidates:
        return None

    q = (query or "").lower()
    intent = "general"

    if any(word in q for word in ("cheap", "budget", "affordable", "premium", "cost")):
        intent = "affordability"
        ranked = sorted(candidates, key=lambda p: _safe_float(p.get("premium_annual")) or float("inf"))
    elif any(word in q for word in ("coverage", "cover", "sum insured", "protection")):
        intent = "coverage"
        ranked = sorted(candidates, key=lambda p: _safe_float(p.get("coverage_amount")) or 0, reverse=True)
    elif any(word in q for word in ("claim", "settlement", "reliable", "trust", "safe")):
        intent = "reliability"
        ranked = sorted(candidates, key=lambda p: _safe_float(p.get("claim_settlement_ratio")) or 0, reverse=True)
    elif any(word in q for word in ("rating", "best", "top")):
        intent = "rating"
        ranked = sorted(candidates, key=lambda p: _safe_float(p.get("rating")) or 0, reverse=True)
    else:
        ranked = candidates

    top = ranked[:3]
    user_context = metadata.get("user_context") or {}

    lines = [
        "Using your recommended policy shortlist, here are focused insights:",
        "",
    ]
    if query:
        lines.append(f"Your question: {query}")
        lines.append("")

    for idx, policy in enumerate(top, start=1):
        name = policy.get("name") or "Policy"
        provider = policy.get("provider") or "Unknown provider"
        premium = _safe_float(policy.get("premium_annual"))
        coverage = _safe_float(policy.get("coverage_amount"))
        csr = _safe_float(policy.get("claim_settlement_ratio"))
        rating = _safe_float(policy.get("rating"))

        lines.append(f"{idx}. {name} - {provider}")
        lines.append(f"   Annual premium: {'Rs ' + format(premium, ',.0f') if premium is not None else 'N/A'}")
        lines.append(f"   Coverage: {'Rs ' + format(coverage, ',.0f') if coverage is not None else 'N/A'}")
        lines.append(f"   Claim settlement ratio: {f'{csr:.1f}%' if csr is not None else 'N/A'}")
        lines.append(f"   Rating: {f'{rating:.1f}/5' if rating is not None else 'N/A'}")
        lines.append("")

    if user_context.get("category"):
        lines.append(f"Context category: {user_context.get('category')}")
    if user_context.get("budget") not in (None, ""):
        budget = _safe_float(user_context.get("budget"))
        if budget is not None:
            lines.append(f"Your stated budget: Rs {budget:,.0f}")
    if user_context.get("coverage_needed") not in (None, ""):
        coverage_needed = _safe_float(user_context.get("coverage_needed"))
        if coverage_needed is not None:
            lines.append(f"Your stated coverage need: Rs {coverage_needed:,.0f}")

    lines.append("Follow-up tip: Ask for a side-by-side comparison on premium vs coverage vs claim ratio.")

    return {
        "report_id": f"chat-{user.id}-{datetime.now().strftime('%Y%m%d%H%M%S')}",
        "response_mode": "context_chat",
        "chat_intent": intent,
        "recommendations": "\n".join(lines),
        "recommended_policies": ranked,
        "reasoning": "Context-aware response generated from recommended policy metadata and user context.",
        "total_policies_analyzed": len(candidates),
    }


def get_recommendations(
    db: Session,
    user: User,
    request_data: Dict[str, Any],
    category_slug_map: Dict[str, str],
    policy_to_dict_fn,
) -> Dict[str, Any]:
    reqs = request_data.get("user_requirements") or {}
    metadata = request_data.get("metadata") or reqs.get("metadata") or {}
    category = (request_data.get("category") or reqs.get("category", "")).strip()

    if not category:
        contextual_response = build_contextual_chat_response(
            db=db,
            query=(reqs.get("query") or "").strip(),
            metadata=metadata,
            user=user,
            category_slug_map=category_slug_map,
            policy_to_dict_fn=policy_to_dict_fn,
        )
        if contextual_response:
            return contextual_response
        raise ValueError("Insurance category is required")

    budget = _to_float(reqs.get("budget"))
    coverage_needed = _to_float(reqs.get("coverage_needed"))
    priority = reqs.get("priority")
    query = reqs.get("query")

    custom_text = (
        (request_data.get("custom_text") or "").strip()
        or (reqs.get("custom_text") or "").strip()
        or None
    )

    if not custom_text:
        raise ValueError("Specific Requirements is required")

    # Extract type_id directly from request
    type_id = request_data.get("type_id") or reqs.get("type_id")
    if type_id in ("", "all_types", "null", None):
        type_id = None
    if type_id:
        try:
            type_id = int(type_id)
            # Find the category name
            from app.core.recommendation_engine import SLUG_TO_CATEGORY
            category_name = SLUG_TO_CATEGORY.get(category.lower(), category)
            
            # Validate type_id against category
            from sqlalchemy import cast, String
            valid_type = (
                db.query(InsuranceType)
                .join(InsuranceCategory)
                .filter(
                    InsuranceType.id == type_id,
                    (InsuranceCategory.name == category_name) | (cast(InsuranceCategory.id, String) == str(category))
                )
                .first()
            )
            
            if not valid_type:
                raise ValueError(f"Selected type (ID: {type_id}) does not belong to category: {category_name}")
        except (TypeError, ValueError) as e:
            if "does not belong to category" in str(e):
                raise
            type_id = None

    engine = RecommendationEngine(db)
    return engine.generate_recommendations(
        user=user,
        category_slug=category,
        budget=budget,
        coverage_needed=coverage_needed,
        priority=priority,
        query=query,
        custom_text=custom_text,
        type_id=type_id,
    )


def get_recommendation_history(db: Session, user_id: int, category_slug_map: Dict[str, str], policy_to_dict_fn):
    rows = (
        db.query(RecommendationHistory, InsurancePolicy, InsuranceCompany)
        .join(InsurancePolicy, RecommendationHistory.policy_id == InsurancePolicy.id)
        .join(InsuranceCompany, InsurancePolicy.company_id == InsuranceCompany.id)
        .filter(RecommendationHistory.user_id == user_id)
        .order_by(desc(RecommendationHistory.created_at), desc(RecommendationHistory.id))
        .all()
    )

    payload = []
    for rec, policy, company in rows:
        item = policy_to_dict_fn(policy, category_slug_map=category_slug_map)
        item["recommendation_score"] = float(rec.recommendation_score) if rec.recommendation_score is not None else None
        item["recommended_at"] = rec.created_at.isoformat() if rec.created_at else None
        item["provider"] = company.company_name
        payload.append(item)
    return payload


def generate_and_log_recommendations(
    db: Session,
    user: User,
    request_data: Dict[str, Any],
    category_slug_map: Dict[str, str],
    policy_to_dict_fn,
) -> Dict[str, Any]:
    result = get_recommendations(
        db=db,
        user=user,
        request_data=request_data,
        category_slug_map=category_slug_map,
        policy_to_dict_fn=policy_to_dict_fn,
    )

    if result.get("response_mode") == "context_chat":
        return result

    generated_at = datetime.now(timezone.utc)
    latest_history = (
        db.query(RecommendationHistory)
        .filter(RecommendationHistory.user_id == user.id)
        .order_by(desc(RecommendationHistory.created_at), desc(RecommendationHistory.id))
        .limit(3)
        .all()
    )
    for item in latest_history:
        db.add(
            RecommendationLog(
                user_id=user.id,
                policy_id=item.policy_id,
                recommendation_score=item.recommendation_score,
                algorithm_used="weighted_scoring_v1",
                created_at=generated_at,
            )
        )
    db.commit()
    return result
