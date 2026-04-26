import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.constants import CATEGORY_SLUG
from app.api.routes.auth import current_user
from app.db.database import get_db
from app.schemas.policy_schema import RecommendationRequest
from app.services.policy_service import policy_to_dict
from app.services.recommendation_service import (
	generate_and_log_recommendations,
	get_recommendation_history,
	get_recommendations,
)
from app.models import User

logger = logging.getLogger(__name__)

ai_router = APIRouter(prefix="/ai")
router = APIRouter(prefix="/recommendations")


@ai_router.post("/recommend")
async def recommend(
	request: RecommendationRequest,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return get_recommendations(
			db=db,
			user=user,
			request_data=request.model_dump(),
			category_slug_map=CATEGORY_SLUG,
			policy_to_dict_fn=policy_to_dict,
		)
	except ValueError as exc:
		raise HTTPException(400, str(exc))
	except Exception as exc:
		logger.error(f"Recommendation error: {exc}")
		raise HTTPException(500, f"Failed to generate recommendations: {exc}")


@router.get("")
async def recommendation_history(
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return get_recommendation_history(
		db=db,
		user_id=user.id,
		category_slug_map=CATEGORY_SLUG,
		policy_to_dict_fn=policy_to_dict,
	)


@router.post("/generate")
async def generate_recommendations(
	request: RecommendationRequest,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	try:
		return generate_and_log_recommendations(
			db=db,
			user=user,
			request_data=request.model_dump(),
			category_slug_map=CATEGORY_SLUG,
			policy_to_dict_fn=policy_to_dict,
		)
	except ValueError as exc:
		raise HTTPException(400, str(exc))
	except Exception as exc:
		logger.error(f"Recommendation error: {exc}")
		raise HTTPException(500, f"Failed to generate recommendations: {exc}")
