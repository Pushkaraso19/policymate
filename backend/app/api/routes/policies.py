from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.constants import CATEGORY_FORM_FIELDS, CATEGORY_SLUG
from app.api.routes.auth import current_user
from app.core.recommendation_engine import SLUG_TO_CATEGORY
from app.db.database import get_db
from app.services.policy_service import (
	fetch_policies,
	fetch_policy_detail,
	fetch_policy_hospitals,
	fetch_recommended_policies,
)
from app.schemas.policy_schema import CategoryResponse
from app.models import InsuranceCategory, InsuranceType, User

router = APIRouter(prefix="/policies")
categories_router = APIRouter(prefix="/categories")

PREFERRED_CATEGORY_SLUG = {}
for slug, name in SLUG_TO_CATEGORY.items():
	PREFERRED_CATEGORY_SLUG.setdefault(name, slug)

FORM_SCHEMA_TYPE_FIELD_NAMES = {
	"insurance_type",
	"type_id",
	"vehicle_type",
	"property_type",
	"farm_type",
	"user_type",
	"pet_type",
	"device_type",
	"gadget_type",
	"trip_type",
}


def split_form_fields(fields: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], Optional[Dict[str, Any]]]:
	structured_fields = []
	custom_field = None

	for field in fields:
		if not isinstance(field, dict):
			continue
		if field.get("name") == "custom_text":
			custom_field = field
		elif field.get("source") == "insurance_types" or field.get("name") in FORM_SCHEMA_TYPE_FIELD_NAMES:
			continue
		else:
			structured_fields.append(field)

	return structured_fields, custom_field


def category_slug(category: InsuranceCategory) -> str:
	return PREFERRED_CATEGORY_SLUG.get(category.name, CATEGORY_SLUG.get(category.name, category.name.lower().replace(" ", "_")))


def type_options_payload(types: List[InsuranceType]) -> List[Dict[str, Any]]:
	type_options = [
		{
			"id": item.id,
			"name": item.name,
			"description": item.description,
			"slug": category_slug(item.category) if item.category else None,
		}
		for item in types
	]
	type_options.insert(0, {
		"id": None,
		"name": "All Types",
		"description": "View all policies under this category",
		"slug": None,
	})
	return type_options


@router.get("")
async def get_policies(
	category: Optional[str] = None,
	min_coverage: Optional[float] = None,
	max_premium: Optional[float] = None,
	provider: Optional[str] = None,
	search: Optional[str] = None,
	page: Optional[int] = None,
	limit: int = 9,
	db: Session = Depends(get_db),
):
	return fetch_policies(
		db=db,
		slug_to_category=SLUG_TO_CATEGORY,
		category_slug_map=CATEGORY_SLUG,
		category=category,
		min_coverage=min_coverage,
		max_premium=max_premium,
		provider=provider,
		search=search,
		page=page,
		limit=limit,
	)


@router.get("/recommended")
async def get_recommended_policies(
	limit: int = 8,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return fetch_recommended_policies(db=db, category_slug_map=CATEGORY_SLUG, user_id=user.id, limit=limit)


@router.get("/{policy_id:int}")
async def get_policy(
	policy_id: int,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return fetch_policy_detail(db=db, category_slug_map=CATEGORY_SLUG, user_id=user.id, policy_id=policy_id)
	except LookupError as exc:
		raise HTTPException(404, str(exc))


@router.get("/{policy_id:int}/hospitals")
async def get_policy_hospitals(
	policy_id: int,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return fetch_policy_hospitals(db=db, policy_id=policy_id)
	except LookupError as exc:
		raise HTTPException(404, str(exc))


@categories_router.get("", response_model=List[CategoryResponse])
async def get_categories(db: Session = Depends(get_db)):
	categories = db.query(InsuranceCategory).all()
	payload = []
	for category in categories:
		# Fetch types for each category
		types = (
			db.query(InsuranceType)
			.filter(InsuranceType.category_id == category.id)
			.order_by(InsuranceType.name.asc())
			.all()
		)
		form_schema = category.form_schema if isinstance(category.form_schema, dict) else {}
		fields = form_schema.get("fields") if isinstance(form_schema.get("fields"), list) else []
		structured_fields, custom_field = split_form_fields(fields)
		
		payload.append({
			"id": category.id,
			"name": category.name,
			"slug": category_slug(category),
			"description": category.description,
			"structured_fields": structured_fields,
			"custom_field": custom_field,
			"types": type_options_payload(types),
		})
	return payload


@categories_router.get("/{req_category_slug}/form-schema")
async def get_category_form_schema(req_category_slug: str, db: Session = Depends(get_db)):
	category = None
	if req_category_slug.isdigit():
		category = db.query(InsuranceCategory).filter(InsuranceCategory.id == int(req_category_slug)).first()
	category_name = SLUG_TO_CATEGORY.get(req_category_slug.lower(), req_category_slug.replace("_", " ").title())
	if not category:
		category = (
			db.query(InsuranceCategory)
			.filter(func.lower(InsuranceCategory.name) == category_name.lower())
			.first()
		)
	if not category:
		raise HTTPException(status.HTTP_404_NOT_FOUND, f"Category '{req_category_slug}' not found")

	live_types = (
		db.query(InsuranceType)
		.filter(InsuranceType.category_id == category.id)
		.order_by(InsuranceType.name.asc())
		.all()
	)

	schema_payload = category.form_schema if isinstance(category.form_schema, dict) else {}
	fallback_fields = CATEGORY_FORM_FIELDS.get(
		category_slug(category),
		[],
	)
	schema_fields = schema_payload.get("fields") if isinstance(schema_payload.get("fields"), list) else fallback_fields
	schema_title = schema_payload.get("title") if isinstance(schema_payload.get("title"), str) else f"{category.name} Form"
	structured_fields, custom_field = split_form_fields(schema_fields)

	return {
		"category": {
			"id": category.id,
			"name": category.name,
			"slug": category_slug(category),
			"description": category.description,
		},
		"id": category.id,
		"name": category.name,
		"slug": category_slug(category),
		"description": category.description,
		"type_options": type_options_payload(live_types),
		"types": type_options_payload(live_types),
		"title": schema_title,
		"structured_fields": structured_fields,
		"custom_field": custom_field,
		"schema_source": "database" if schema_payload else "fallback",
	}
