from sqlalchemy import BigInteger, Boolean, Column, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import relationship

from app.db.database import Base


class User(Base):
	__tablename__ = "users"
	id = Column(Integer, primary_key=True)
	full_name = Column(String(150), nullable=False)
	email = Column(String(150), unique=True, nullable=False)
	password_hash = Column(Text, nullable=False)
	phone = Column(String(20))
	profile_completed = Column(Boolean, default=False)
	age = Column(Integer)
	gender = Column(String(10))
	city = Column(String(100))
	occupation = Column(String(100), nullable=True)
	risk_appetite = Column(String(50), nullable=True)
	state = Column(String(100), nullable=True)
	created_at = Column(DateTime)

	preferences = relationship("UserPreference", back_populates="user", uselist=False,
							   cascade="all, delete-orphan")
	saved_policies = relationship("SavedPolicy", back_populates="user",
								  cascade="all, delete-orphan")
	comparison_sessions = relationship("ComparisonSession", back_populates="user",
									   cascade="all, delete-orphan")
	recommendation_history = relationship("RecommendationHistory", back_populates="user",
										  cascade="all, delete-orphan")


class UserPreference(Base):
	__tablename__ = "user_preferences"
	id = Column(Integer, primary_key=True)
	user_id = Column(Integer, ForeignKey("users.id"))
	preferred_category_id = Column(Integer, ForeignKey("insurance_categories.id"))
	preferred_type_id = Column(Integer, ForeignKey("insurance_types.id"))
	budget = Column(Numeric(12, 2))
	coverage_needed = Column(BigInteger)
	risk_appetite = Column(String(50))
	dependents = Column(Integer)
	created_at = Column(DateTime)
	user = relationship("User", back_populates="preferences")


class SavedPolicy(Base):
	__tablename__ = "saved_policies"
	id = Column(Integer, primary_key=True)
	user_id = Column(Integer, ForeignKey("users.id"))
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	saved_at = Column(DateTime)
	user = relationship("User", back_populates="saved_policies")
	policy = relationship("InsurancePolicy")
