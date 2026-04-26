from typing import List, Optional

from pydantic import BaseModel, EmailStr


class UserRegisterCreate(BaseModel):
	email: EmailStr
	password: str
	full_name: str


class UserLoginCreate(BaseModel):
	email: EmailStr
	password: str


class UserProfileUpdate(BaseModel):
	full_name: Optional[str] = None
	phone: Optional[str] = None
	age: Optional[int] = None
	gender: Optional[str] = None
	city: Optional[str] = None
	annual_income: Optional[float] = None
	family_size: Optional[int] = None
	risk_appetite: Optional[str] = None
	coverage_needed: Optional[int] = None
	occupation: Optional[str] = None
	state: Optional[str] = None
	existing_policies: Optional[List[str]] = None
	health_conditions: Optional[List[str]] = None
	profile_completed: Optional[bool] = None


class ProfilePreferencesUpdate(BaseModel):
	preferred_category_id: Optional[int] = None
	preferred_type_id: Optional[int] = None
	budget: Optional[float] = None
	coverage_needed: Optional[int] = None
	risk_appetite: Optional[str] = None
	dependents: Optional[int] = None


class UserProfilePayload(BaseModel):
	age: Optional[int] = None
	gender: Optional[str] = None
	city: Optional[str] = None
	risk_appetite: Optional[str] = None
	annual_income: Optional[float] = None
	family_size: Optional[int] = None
	coverage_needed: Optional[int] = None
	occupation: Optional[str] = None
	state: Optional[str] = None


class UserResponse(BaseModel):
	id: int
	email: EmailStr
	full_name: str
	phone: Optional[str] = None
	profile_completed: bool
	profile: UserProfilePayload


class AuthResponse(BaseModel):
	token: str
	user: UserResponse


class MessageResponse(BaseModel):
	message: str


class SavedPolicyStatusResponse(MessageResponse):
	saved: bool
