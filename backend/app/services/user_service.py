from datetime import datetime, timezone
import json
from typing import Any, Callable, Dict

from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.models import (
    ClickEvent,
    ComparisonSession,
    InsuranceCompany,
    InsurancePolicy,
    PolicyView,
    RecommendationHistory,
    RecommendationLog,
    SavedPolicy,
    SearchLog,
    User,
    UserPreference,
)


def serialize_user(user: User) -> dict:
    prefs = user.preferences
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "phone": user.phone,
        "profile_completed": bool(user.profile_completed),
        "profile": {
            "age": user.age,
            "gender": user.gender,
            "city": user.city,
            "risk_appetite": getattr(user, "risk_appetite", None),
            "annual_income": float(prefs.budget) if prefs and prefs.budget else None,
            "family_size": prefs.dependents if prefs else None,
            "coverage_needed": prefs.coverage_needed if prefs else None,
            "occupation": getattr(user, "occupation", None),
            "state": getattr(user, "state", None),
        },
    }


def update_user_profile(db: Session, user: User, profile_data: Dict[str, Any]) -> dict:
    for field in ("full_name", "phone", "age", "gender", "city", "occupation", "risk_appetite", "state"):
        val = profile_data.get(field)
        if val is not None:
            setattr(user, field, val)

    if profile_data.get("profile_completed") is not None:
        user.profile_completed = profile_data["profile_completed"]

    prefs = user.preferences
    if not prefs:
        prefs = UserPreference(user_id=user.id, created_at=datetime.now(timezone.utc))
        db.add(prefs)

    if profile_data.get("annual_income") is not None:
        prefs.budget = profile_data["annual_income"]
    if profile_data.get("family_size") is not None:
        prefs.dependents = profile_data["family_size"]
    if profile_data.get("coverage_needed") is not None:
        prefs.coverage_needed = profile_data["coverage_needed"]

    db.commit()
    db.refresh(user)
    return serialize_user(user)


def update_user_profile_preferences(db: Session, user: User, pref_data: Dict[str, Any]) -> dict:
    prefs = user.preferences
    if not prefs:
        prefs = UserPreference(user_id=user.id, created_at=datetime.now(timezone.utc))
        db.add(prefs)

    if pref_data.get("preferred_category_id") is not None:
        prefs.preferred_category_id = pref_data["preferred_category_id"]
    if pref_data.get("preferred_type_id") is not None:
        prefs.preferred_type_id = pref_data["preferred_type_id"]
    if pref_data.get("budget") is not None:
        prefs.budget = pref_data["budget"]
    if pref_data.get("coverage_needed") is not None:
        prefs.coverage_needed = pref_data["coverage_needed"]
    if pref_data.get("risk_appetite") is not None:
        prefs.risk_appetite = pref_data["risk_appetite"]
    if pref_data.get("dependents") is not None:
        prefs.dependents = pref_data["dependents"]

    db.commit()
    db.refresh(user)
    return serialize_user(user)


def get_dashboard_summary(db: Session, user: User, policy_to_dict: Callable[..., dict]) -> dict:
    saved_count = db.query(func.count(SavedPolicy.id)).filter(SavedPolicy.user_id == user.id).scalar() or 0
    comparison_count = db.query(func.count(ComparisonSession.id)).filter(ComparisonSession.user_id == user.id).scalar() or 0
    recommendation_count = db.query(func.count(RecommendationHistory.id)).filter(RecommendationHistory.user_id == user.id).scalar() or 0
    avg_recommendation_score = db.query(func.avg(RecommendationHistory.recommendation_score)).filter(
        RecommendationHistory.user_id == user.id
    ).scalar()

    recent_views = (
        db.query(PolicyView, InsurancePolicy, InsuranceCompany)
        .join(InsurancePolicy, PolicyView.policy_id == InsurancePolicy.id)
        .join(InsuranceCompany, InsurancePolicy.company_id == InsuranceCompany.id)
        .filter(PolicyView.user_id == user.id)
        .order_by(desc(PolicyView.viewed_at), desc(PolicyView.id))
        .limit(50)
        .all()
    )

    recently_viewed = []
    seen_policy_ids = set()
    for view, policy, company in recent_views:
        if policy.id in seen_policy_ids:
            continue
        seen_policy_ids.add(policy.id)
        payload = policy_to_dict(policy)
        payload["viewed_at"] = view.viewed_at.isoformat() if view.viewed_at else None
        payload["provider"] = company.company_name
        recently_viewed.append(payload)
        if len(recently_viewed) >= 6:
            break

    analytics_counts = {
        "search_count": db.query(func.count(SearchLog.id)).filter(SearchLog.user_id == user.id).scalar() or 0,
        "policy_view_count": db.query(func.count(PolicyView.id)).filter(PolicyView.user_id == user.id).scalar() or 0,
        "click_count": db.query(func.count(ClickEvent.id)).filter(ClickEvent.user_id == user.id).scalar() or 0,
        "recommendation_log_count": db.query(func.count(RecommendationLog.id)).filter(RecommendationLog.user_id == user.id).scalar() or 0,
    }

    saved_rows = (
        db.query(SavedPolicy, InsurancePolicy)
        .join(InsurancePolicy, SavedPolicy.policy_id == InsurancePolicy.id)
        .filter(SavedPolicy.user_id == user.id)
        .order_by(desc(SavedPolicy.id))
        .limit(6)
        .all()
    )
    saved_policies_list = [policy_to_dict(policy) for _, policy in saved_rows if policy]

    compare_sessions = (
        db.query(ComparisonSession)
        .filter(ComparisonSession.user_id == user.id)
        .order_by(desc(ComparisonSession.created_at), desc(ComparisonSession.id))
        .limit(5)
        .all()
    )
    recent_comparisons = []
    for session in compare_sessions:
        policies = [policy_to_dict(cp.policy) for cp in session.comparison_policies if cp.policy]
        comp_data = None
        raw = getattr(session, "comparison_data", None)
        if raw:
            try:
                comp_data = json.loads(raw) if isinstance(raw, str) else raw
            except Exception:
                comp_data = None
        recent_comparisons.append(
            {
                "id": session.id,
                "created_at": session.created_at.isoformat() if session.created_at else None,
                "policy_ids": [cp.policy_id for cp in session.comparison_policies],
                "policies": policies,
                "comparison_data": comp_data,
            }
        )

    recommendation_section_title = "Popular Policies"
    popular_rows = (
        db.query(InsurancePolicy, func.count(PolicyView.id).label("view_count"))
        .outerjoin(PolicyView, PolicyView.policy_id == InsurancePolicy.id)
        .group_by(InsurancePolicy.id)
        .order_by(desc("view_count"), desc(InsurancePolicy.id))
        .limit(3)
        .all()
    )
    recommendation_history = []
    for policy, _ in popular_rows:
        payload = policy_to_dict(policy)
        recommendation_history.append(payload)

    print("Recommendations:", recommendation_history)

    return {
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
        },
        "stats": {
            "saved_policies": saved_count,
            "comparisons": comparison_count,
            "recommendations": recommendation_count,
            "average_recommendation_score": float(avg_recommendation_score) if avg_recommendation_score is not None else None,
        },
        "recently_viewed_policies": recently_viewed,
        "saved_policies": saved_policies_list,
        "recent_comparisons": recent_comparisons,
        "recommendation_history": recommendation_history,
        "recommendation_section_title": recommendation_section_title,
        "analytics": analytics_counts,
    }
