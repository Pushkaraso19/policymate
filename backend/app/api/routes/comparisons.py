from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.constants import CATEGORY_SLUG
from app.api.routes.auth import current_user
from app.db.database import get_db
from app.schemas.policy_schema import ComparisonCreate
from app.services.comparison_service import (
	create_comparison,
	delete_compare_session,
	get_comparison,
	get_compare_history,
	get_comparisons,
)
from app.services.policy_service import (
	fetch_saved_policies,
	fetch_saved_policies_v2,
	policy_to_dict,
	save_policy,
	unsave_policy,
)
from app.models import User

comparisons_router = APIRouter(prefix="/comparisons")
compare_router = APIRouter(prefix="/compare")
save_router = APIRouter()


@comparisons_router.post("")
async def create_comparison_endpoint(
	data: ComparisonCreate,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return create_comparison(db=db, user_id=user.id, payload=data.model_dump())


@compare_router.post("")
async def create_compare_session(
	data: ComparisonCreate,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return create_comparison(db=db, user_id=user.id, payload=data.model_dump())


@compare_router.get("/history")
async def compare_history(
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return get_compare_history(
		db=db,
		user_id=user.id,
		category_slug_map=CATEGORY_SLUG,
		policy_to_dict_fn=policy_to_dict,
	)


@compare_router.delete("/{comparison_id}")
async def delete_compare(
	comparison_id: int,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return delete_compare_session(db=db, user_id=user.id, comparison_id=comparison_id)
	except LookupError as exc:
		raise HTTPException(404, str(exc))


@comparisons_router.delete("/{comparison_id}")
async def delete_comparison_endpoint(
	comparison_id: int,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return delete_compare_session(db=db, user_id=user.id, comparison_id=comparison_id)
	except LookupError as exc:
		raise HTTPException(404, str(exc))


@comparisons_router.get("")
async def comparisons_list(
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return get_comparisons(db=db, user_id=user.id)


@comparisons_router.get("/{comparison_id}")
async def comparison_detail(
	comparison_id: int,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return get_comparison(
			db=db,
			user_id=user.id,
			comparison_id=comparison_id,
			category_slug_map=CATEGORY_SLUG,
			policy_to_dict_fn=policy_to_dict,
		)
	except LookupError as exc:
		raise HTTPException(404, str(exc))


@save_router.get("/policies/saved")
async def get_saved_policies_v2(
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return fetch_saved_policies_v2(db=db, category_slug_map=CATEGORY_SLUG, user_id=user.id)


@save_router.post("/policies/save/{policy_id}")
async def save_policy_v2(
	policy_id: int,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return save_policy(db=db, user_id=user.id, policy_id=policy_id)
	except LookupError as exc:
		raise HTTPException(404, str(exc))


@save_router.delete("/policies/save/{policy_id}")
async def unsave_policy_v2(
	policy_id: int,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return unsave_policy(db=db, user_id=user.id, policy_id=policy_id)
	except LookupError as exc:
		raise HTTPException(404, str(exc))


@save_router.post("/saved-policies")
async def save_policy_legacy(
	policy_id: int,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return save_policy(db=db, user_id=user.id, policy_id=policy_id)
	except LookupError as exc:
		raise HTTPException(404, str(exc))


@save_router.delete("/saved-policies/{policy_id}")
async def unsave_policy_legacy(
	policy_id: int,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return unsave_policy(db=db, user_id=user.id, policy_id=policy_id)
	except LookupError as exc:
		raise HTTPException(404, str(exc))


@save_router.get("/saved-policies")
async def get_saved_policies_legacy(
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return fetch_saved_policies(db=db, category_slug_map=CATEGORY_SLUG, user_id=user.id)
