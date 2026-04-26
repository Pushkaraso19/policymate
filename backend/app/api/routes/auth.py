import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.user_schema import UserLoginCreate, UserProfileUpdate, UserRegisterCreate
from app.services.user_service import serialize_user, update_user_profile
from app.models import User, UserPreference

load_dotenv(Path(__file__).resolve().parents[3] / ".env")

JWT_SECRET = os.environ.get("JWT_SECRET", "policy-mate-secret-key")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_DAYS = 30

security = HTTPBearer()
router = APIRouter(prefix="/auth")


def hash_password(password: str) -> str:
	return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
	return bcrypt.checkpw(password.encode(), hashed.encode())


def create_token(user_id: int, email: str) -> str:
	exp = datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)
	return jwt.encode({"user_id": user_id, "email": email, "exp": exp}, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
	try:
		return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
	except jwt.ExpiredSignatureError:
		raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token expired")
	except jwt.InvalidTokenError:
		raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token")


async def current_user(
	creds: HTTPAuthorizationCredentials = Depends(security),
	db: Session = Depends(get_db),
) -> User:
	payload = decode_token(creds.credentials)
	user = db.query(User).filter(User.id == payload["user_id"]).first()
	if not user:
		raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not found")
	return user


@router.post("/register")
async def register(data: UserRegisterCreate, db: Session = Depends(get_db)):
	if db.query(User).filter(User.email == data.email).first():
		raise HTTPException(400, "Email already registered")

	user = User(
		email=data.email,
		full_name=data.full_name,
		password_hash=hash_password(data.password),
		created_at=datetime.now(timezone.utc),
	)
	db.add(user)
	db.flush()
	db.add(UserPreference(user_id=user.id, created_at=datetime.now(timezone.utc)))
	db.commit()
	db.refresh(user)

	return {"token": create_token(user.id, user.email), "user": serialize_user(user)}


@router.post("/login")
async def login(data: UserLoginCreate, db: Session = Depends(get_db)):
	user = db.query(User).filter(User.email == data.email).first()
	if not user or not verify_password(data.password, user.password_hash):
		raise HTTPException(401, "Invalid email or password")
	return {"token": create_token(user.id, user.email), "user": serialize_user(user)}


@router.get("/me")
async def get_me(user: User = Depends(current_user)):
	return serialize_user(user)


@router.put("/profile")
async def update_auth_profile(
	data: UserProfileUpdate,
	user: User = Depends(current_user),
	db: Session = Depends(get_db),
):
	return update_user_profile(db=db, user=user, profile_data=data.model_dump())
