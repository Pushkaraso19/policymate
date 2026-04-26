from datetime import datetime, timezone
import json

from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.models import ComparisonPolicy, ComparisonSession


def create_comparison(db: Session, user_id: int, payload: dict) -> dict:
    policy_ids = payload.get("policy_ids") or []
    comparison_data = payload.get("comparison_data")

    if comparison_data and isinstance(comparison_data.get("policies"), list):
        extracted = [
            int(policy["policy_id"])
            for policy in comparison_data["policies"]
            if isinstance(policy, dict) and policy.get("policy_id") is not None
        ]
        if extracted:
            policy_ids = extracted

    comp_data_str = json.dumps(comparison_data) if comparison_data else None

    session = ComparisonSession(user_id=user_id, created_at=datetime.now(timezone.utc))
    try:
        session.comparison_data = comp_data_str
    except AttributeError:
        pass

    db.add(session)
    db.flush()
    for policy_id in policy_ids:
        db.add(ComparisonPolicy(comparison_id=session.id, policy_id=policy_id))
    db.commit()

    return {"id": session.id, "message": "Comparison saved successfully"}


def get_compare_history(db: Session, user_id: int, category_slug_map: dict, policy_to_dict_fn):
    sessions = (
        db.query(ComparisonSession)
        .filter(ComparisonSession.user_id == user_id)
        .order_by(desc(ComparisonSession.created_at), desc(ComparisonSession.id))
        .all()
    )

    history = []
    for session in sessions:
        policies = [
            policy_to_dict_fn(cp.policy, category_slug_map=category_slug_map)
            for cp in session.comparison_policies
            if cp.policy
        ]

        comp_data = None
        raw = getattr(session, "comparison_data", None)
        if raw:
            try:
                comp_data = json.loads(raw) if isinstance(raw, str) else raw
            except Exception:
                comp_data = None

        history.append(
            {
                "id": session.id,
                "comparison_name": f"Comparison #{session.id}",
                "created_at": session.created_at.isoformat() if session.created_at else None,
                "policy_ids": [cp.policy_id for cp in session.comparison_policies],
                "policies": policies,
                "comparison_data": comp_data,
            }
        )
    return history


def delete_compare_session(db: Session, user_id: int, comparison_id: int) -> dict:
    session = db.query(ComparisonSession).filter(
        ComparisonSession.id == comparison_id,
        ComparisonSession.user_id == user_id,
    ).first()

    if not session:
        raise LookupError("Comparison not found")

    db.delete(session)
    db.commit()
    return {"message": "Comparison deleted successfully", "id": comparison_id}


def get_comparisons(db: Session, user_id: int):
    sessions = db.query(ComparisonSession).filter(ComparisonSession.user_id == user_id).all()
    return [
        {
            "id": session.id,
            "comparison_name": f"Comparison #{session.id}",
            "policy_ids": [cp.policy_id for cp in session.comparison_policies],
            "created_at": session.created_at.isoformat() if session.created_at else None,
        }
        for session in sessions
    ]


def get_comparison(db: Session, user_id: int, comparison_id: int, category_slug_map: dict, policy_to_dict_fn):
    session = db.query(ComparisonSession).filter(
        ComparisonSession.id == comparison_id,
        ComparisonSession.user_id == user_id,
    ).first()
    if not session:
        raise LookupError("Comparison not found")

    policies = [
        policy_to_dict_fn(cp.policy, category_slug_map=category_slug_map)
        for cp in session.comparison_policies
        if cp.policy
    ]

    return {
        "comparison": {
            "id": session.id,
            "comparison_name": f"Comparison #{session.id}",
            "created_at": session.created_at.isoformat() if session.created_at else None,
        },
        "policies": policies,
    }
