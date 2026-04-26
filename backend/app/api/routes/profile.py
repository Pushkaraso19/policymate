from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.constants import CATEGORY_SLUG
from app.api.routes.auth import current_user
from app.db.database import get_db
from app.schemas.user_schema import ProfilePreferencesUpdate, UserProfileUpdate
from app.services.policy_service import policy_to_dict
from app.services.user_service import (
	get_dashboard_summary,
	serialize_user,
	update_user_profile,
	update_user_profile_preferences,
)
from app.models import User

router = APIRouter(prefix="/profile")
dashboard_router = APIRouter(prefix="/dashboard")


@router.put("")
async def update_profile(
	data: UserProfileUpdate,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return update_user_profile(db=db, user=user, profile_data=data.model_dump())


@router.get("")
async def get_profile(user: User = Depends(current_user)):
	return serialize_user(user)


@router.put("/preferences")
async def update_profile_preferences(
	data: ProfilePreferencesUpdate,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return update_user_profile_preferences(db=db, user=user, pref_data=data.model_dump())


@dashboard_router.get("/summary")
async def get_profile_dashboard_summary(
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return get_dashboard_summary(
		db=db,
		user=user,
		policy_to_dict=lambda policy, detailed=False: policy_to_dict(
			policy,
			category_slug_map=CATEGORY_SLUG,
			detailed=detailed,
		),
	)
