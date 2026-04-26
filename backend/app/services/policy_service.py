from datetime import datetime, timezone
from typing import Any, Dict, Optional

from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.models import (
    Hospital,
    InsuranceCategory,
    InsuranceCompany,
    InsurancePolicy,
    InsuranceType,
    NetworkHospital,
    PolicyView,
    RecommendationHistory,
    SavedPolicy,
)


def policy_to_dict(policy: InsurancePolicy, category_slug_map: Dict[str, str], detailed: bool = False) -> dict:
    company = policy.company
    ins_type = policy.ins_type
    cat_name = ins_type.category.name if (ins_type and ins_type.category) else ""
    slug = category_slug_map.get(cat_name, cat_name.lower().replace(" ", "_"))

    premium_annual = None
    for rule in sorted(policy.premium_rules, key=lambda r: r.age_min or 0):
        if rule.premium_amount:
            lo, hi = (rule.age_min or 0), (rule.age_max or 999)
            if lo <= 30 <= hi:
                premium_annual = float(rule.premium_amount)
                break
    if premium_annual is None:
        for rule in policy.premium_rules:
            if rule.premium_amount:
                premium_annual = float(rule.premium_amount)
                break
    premium_monthly = round(premium_annual / 12) if premium_annual else None

    coverage_amount = policy.coverage_min
    for plan in policy.plans:
        if plan.coverage_amount:
            coverage_amount = plan.coverage_amount
            break

    csr = float(policy.claim_settlement_ratio or (company.claim_settlement_ratio if company else None) or 0) or None

    result = {
        "id": policy.id,
        "name": policy.policy_name,
        "provider": company.company_name if company else "",
        "category": slug,
        "coverage_amount": coverage_amount,
        "premium_monthly": premium_monthly,
        "premium_annual": premium_annual,
        "key_features": [f.feature_name for f in policy.features],
        "eligibility": {"min_age": policy.min_age, "max_age": policy.max_age},
        "description": policy.policy_description or "",
        "rating": float(company.rating) if company and company.rating else None,
        "claim_settlement_ratio": csr,
        "company": {
            "name": company.company_name if company else "",
            "claim_settlement_ratio": float(company.claim_settlement_ratio) if company and company.claim_settlement_ratio else None,
        },
    }

    if detailed:
        result.update(
            {
                "terms_url": policy.policy_brochure_url,
                "coverage_max": policy.coverage_max,
                "tenure_min": policy.tenure_min,
                "tenure_max": policy.tenure_max,
                "type": ins_type.name if ins_type else "",
                "addons": [
                    {
                        "name": addon.addon_name,
                        "description": addon.addon_description,
                        "price": float(addon.addon_price) if addon.addon_price else None,
                    }
                    for addon in policy.addons
                ],
                "plans": [
                    {
                        "name": plan.plan_name,
                        "coverage": plan.coverage_amount,
                        "premium": float(plan.premium_amount)
                        if plan.premium_amount
                        else (
                            float(premium_annual) * (float(plan.coverage_amount) / float(coverage_amount))
                            if premium_annual is not None and plan.coverage_amount and coverage_amount
                            else None
                        ),
                        "tenure": plan.tenure_years,
                        "deductible": plan.deductible_amount,
                    }
                    for plan in policy.plans
                ],
                "features": [{"name": feature.feature_name, "value": feature.feature_value} for feature in policy.features],
                "premium_rules": [
                    {
                        "age_min": rule.age_min,
                        "age_max": rule.age_max,
                        "premium_amount": float(rule.premium_amount) if rule.premium_amount else None,
                        "risk_factor": rule.risk_factor,
                    }
                    for rule in sorted(policy.premium_rules, key=lambda item: item.age_min or 0)
                ],
                "reviews": [
                    {
                        "user_name": review.user_name,
                        "rating": review.rating,
                        "review_text": review.review_text,
                        "created_at": review.created_at.isoformat() if review.created_at else None,
                    }
                    for review in policy.reviews
                ],
                "documents": [{"type": document.document_type, "url": document.document_url} for document in policy.documents],
                "network_hospitals_available": bool(
                    ins_type and ins_type.category and ins_type.category.name == "Health Insurance"
                ),
            }
        )

    return result


def fetch_policies(
    db: Session,
    slug_to_category: Dict[str, str],
    category_slug_map: Dict[str, str],
    category: Optional[str] = None,
    min_coverage: Optional[float] = None,
    max_premium: Optional[float] = None,
    provider: Optional[str] = None,
    search: Optional[str] = None,
    page: Optional[int] = None,
    limit: int = 9,
):
    query = (
        db.query(InsurancePolicy)
        .join(InsuranceType, InsurancePolicy.type_id == InsuranceType.id)
        .join(InsuranceCategory, InsuranceType.category_id == InsuranceCategory.id)
    )

    if category and category != "all":
        cat_name = slug_to_category.get(category.lower(), category)
        query = query.filter(InsuranceCategory.name == cat_name)

    if provider:
        query = (
            query.join(InsuranceCompany, InsurancePolicy.company_id == InsuranceCompany.id)
            .filter(InsuranceCompany.company_name.ilike(f"%{provider}%"))
        )

    if search:
        query = query.filter(InsurancePolicy.policy_name.ilike(f"%{search}%"))

    policies = query.all()

    result = []
    for policy in policies:
        payload = policy_to_dict(policy, category_slug_map=category_slug_map)
        if min_coverage and (payload["coverage_amount"] or 0) < min_coverage:
            continue
        if max_premium and payload["premium_annual"] and payload["premium_annual"] > max_premium:
            continue
        result.append(payload)

    if page is not None:
        total = len(result)
        limit = max(1, min(limit, 50))
        total_pages = max(1, -(-total // limit))
        page = max(1, min(page, total_pages))
        offset = (page - 1) * limit
        return {
            "data": result[offset : offset + limit],
            "total": total,
            "page": page,
            "total_pages": total_pages,
        }

    return result


def fetch_recommended_policies(db: Session, category_slug_map: Dict[str, str], user_id: int, limit: int = 8):
    ranked = (
        db.query(RecommendationHistory, InsurancePolicy)
        .join(InsurancePolicy, RecommendationHistory.policy_id == InsurancePolicy.id)
        .filter(RecommendationHistory.user_id == user_id)
        .order_by(desc(RecommendationHistory.recommendation_score), desc(RecommendationHistory.created_at))
        .limit(max(1, min(limit, 20)))
        .all()
    )

    if not ranked:
        fallback = db.query(InsurancePolicy).limit(max(1, min(limit, 20))).all()
        return [policy_to_dict(policy, category_slug_map=category_slug_map) for policy in fallback]

    payload = []
    for rec, policy in ranked:
        item = policy_to_dict(policy, category_slug_map=category_slug_map)
        item["recommendation_score"] = float(rec.recommendation_score) if rec.recommendation_score is not None else None
        item["recommended_at"] = rec.created_at.isoformat() if rec.created_at else None
        payload.append(item)
    return payload


def fetch_saved_policies_v2(db: Session, category_slug_map: Dict[str, str], user_id: int):
    rows = (
        db.query(SavedPolicy, InsurancePolicy, InsuranceCompany)
        .join(InsurancePolicy, SavedPolicy.policy_id == InsurancePolicy.id)
        .join(InsuranceCompany, InsurancePolicy.company_id == InsuranceCompany.id)
        .filter(SavedPolicy.user_id == user_id)
        .order_by(desc(SavedPolicy.saved_at), desc(SavedPolicy.id))
        .all()
    )
    payload = []
    for saved, policy, company in rows:
        item = policy_to_dict(policy, category_slug_map=category_slug_map)
        item["saved_at"] = saved.saved_at.isoformat() if saved.saved_at else None
        item["provider"] = company.company_name
        payload.append(item)
    return payload


def save_policy(db: Session, user_id: int, policy_id: int) -> dict:
    if db.query(SavedPolicy).filter(SavedPolicy.user_id == user_id, SavedPolicy.policy_id == policy_id).first():
        return {"message": "Policy already saved", "saved": True}

    policy = db.query(InsurancePolicy).filter(InsurancePolicy.id == policy_id).first()
    if not policy:
        raise LookupError("Policy not found")

    db.add(SavedPolicy(user_id=user_id, policy_id=policy_id, saved_at=datetime.now(timezone.utc)))
    db.commit()
    return {"message": "Policy saved successfully", "saved": True}


def unsave_policy(db: Session, user_id: int, policy_id: int) -> dict:
    row = db.query(SavedPolicy).filter(SavedPolicy.user_id == user_id, SavedPolicy.policy_id == policy_id).first()
    if not row:
        raise LookupError("Saved policy not found")

    db.delete(row)
    db.commit()
    return {"message": "Policy removed from saved", "saved": False}


def fetch_saved_policies(db: Session, category_slug_map: Dict[str, str], user_id: int):
    rows = db.query(SavedPolicy).filter(SavedPolicy.user_id == user_id).all()
    return [policy_to_dict(row.policy, category_slug_map=category_slug_map) for row in rows if row.policy]


def fetch_policy_detail(db: Session, category_slug_map: Dict[str, str], user_id: int, policy_id: int):
    policy = db.query(InsurancePolicy).filter(InsurancePolicy.id == policy_id).first()
    if not policy:
        raise LookupError("Policy not found")

    db.add(PolicyView(user_id=user_id, policy_id=policy_id, viewed_at=datetime.now(timezone.utc)))
    db.commit()
    return policy_to_dict(policy, category_slug_map=category_slug_map, detailed=True)


def fetch_policy_hospitals(db: Session, policy_id: int):
    policy = db.query(InsurancePolicy).filter(InsurancePolicy.id == policy_id).first()
    if not policy:
        raise LookupError("Policy not found")

    network_rows = db.query(NetworkHospital).filter(NetworkHospital.policy_id == policy_id).all()
    hospital_ids = [row.hospital_id for row in network_rows]

    if not hospital_ids:
        return {"hospital_count": 0, "hospitals": []}

    hospital_rows = db.query(Hospital).filter(Hospital.id.in_(hospital_ids)).all()
    hospitals_list = [
        {"id": hospital.id, "name": hospital.hospital_name, "city": hospital.city, "state": hospital.state}
        for hospital in hospital_rows
    ]
    return {"hospital_count": len(hospitals_list), "hospitals": hospitals_list}
