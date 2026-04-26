from sqlalchemy import BigInteger, Column, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.db.database import Base


class InsuranceCategory(Base):
	__tablename__ = "insurance_categories"
	id = Column(Integer, primary_key=True)
	name = Column(String(200), nullable=False)
	description = Column(Text)
	form_schema = Column(JSONB)
	created_at = Column(DateTime)
	types = relationship("InsuranceType", back_populates="category")


class InsuranceType(Base):
	__tablename__ = "insurance_types"
	id = Column(Integer, primary_key=True)
	category_id = Column(Integer, ForeignKey("insurance_categories.id"))
	name = Column(String(200), nullable=False)
	description = Column(Text)
	created_at = Column(DateTime)
	category = relationship("InsuranceCategory", back_populates="types")
	policies = relationship("InsurancePolicy", back_populates="ins_type")


class InsuranceCompany(Base):
	__tablename__ = "insurance_companies"
	id = Column(Integer, primary_key=True)
	company_name = Column(String(200), nullable=False)
	website_url = Column(Text)
	logo_url = Column(Text)
	claim_settlement_ratio = Column(Numeric(5, 2))
	customer_support_number = Column(String(50))
	rating = Column(Numeric(3, 2))
	created_at = Column(DateTime)
	policies = relationship("InsurancePolicy", back_populates="company")


class InsurancePolicy(Base):
	__tablename__ = "insurance_policies"
	id = Column(Integer, primary_key=True)
	company_id = Column(Integer, ForeignKey("insurance_companies.id"))
	type_id = Column(Integer, ForeignKey("insurance_types.id"))
	policy_name = Column(String(200), nullable=False)
	policy_description = Column(Text)
	min_age = Column(Integer)
	max_age = Column(Integer)
	tenure_min = Column(Integer)
	tenure_max = Column(Integer)
	coverage_min = Column(BigInteger)
	coverage_max = Column(BigInteger)
	claim_settlement_ratio = Column(Numeric(5, 2))
	policy_brochure_url = Column(Text)
	created_at = Column(DateTime)

	company = relationship("InsuranceCompany", back_populates="policies")
	ins_type = relationship("InsuranceType", back_populates="policies")
	plans = relationship("PolicyPlan", back_populates="policy", cascade="all, delete-orphan")
	features = relationship("PolicyFeature", back_populates="policy", cascade="all, delete-orphan")
	addons = relationship("PolicyAddon", back_populates="policy", cascade="all, delete-orphan")
	premium_rules = relationship("PremiumRule", back_populates="policy", cascade="all, delete-orphan")
	documents = relationship("PolicyDocument", back_populates="policy", cascade="all, delete-orphan")
	reviews = relationship("PolicyReview", back_populates="policy", cascade="all, delete-orphan")


class PolicyPlan(Base):
	__tablename__ = "policy_plans"
	id = Column(Integer, primary_key=True)
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	plan_name = Column(String(200))
	coverage_amount = Column(BigInteger)
	premium_amount = Column(Numeric(12, 2))
	tenure_years = Column(Integer)
	deductible_amount = Column(BigInteger)
	created_at = Column(DateTime)
	policy = relationship("InsurancePolicy", back_populates="plans")


class PolicyFeature(Base):
	__tablename__ = "policy_features"
	id = Column(Integer, primary_key=True)
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	feature_name = Column(String(200))
	feature_value = Column(Text)
	policy = relationship("InsurancePolicy", back_populates="features")


class PolicyAddon(Base):
	__tablename__ = "policy_addons"
	id = Column(Integer, primary_key=True)
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	addon_name = Column(String(200))
	addon_description = Column(Text)
	addon_price = Column(Numeric(10, 2))
	policy = relationship("InsurancePolicy", back_populates="addons")


class PremiumRule(Base):
	__tablename__ = "premium_rules"
	id = Column(Integer, primary_key=True)
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	age_min = Column(Integer)
	age_max = Column(Integer)
	premium_amount = Column(Numeric(12, 2))
	risk_factor = Column(String(100))
	policy = relationship("InsurancePolicy", back_populates="premium_rules")


class PolicyDocument(Base):
	__tablename__ = "policy_documents"
	id = Column(Integer, primary_key=True)
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	document_type = Column(String(100))
	document_url = Column(Text)
	policy = relationship("InsurancePolicy", back_populates="documents")


class Hospital(Base):
	__tablename__ = "hospitals"
	id = Column(Integer, primary_key=True)
	hospital_name = Column(String(255), nullable=False)
	city = Column(String(100))
	state = Column(String(100))


class NetworkHospital(Base):
	__tablename__ = "network_hospitals"
	id = Column(Integer, primary_key=True)
	policy_id = Column(Integer, nullable=False)
	hospital_id = Column(Integer, nullable=False)


class PolicyReview(Base):
	__tablename__ = "policy_reviews"
	id = Column(Integer, primary_key=True)
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	user_name = Column(String(150))
	rating = Column(Integer)
	review_text = Column(Text)
	created_at = Column(DateTime)
	policy = relationship("InsurancePolicy", back_populates="reviews")


class RecommendationHistory(Base):
	__tablename__ = "recommendation_history"
	id = Column(Integer, primary_key=True)
	user_id = Column(Integer, ForeignKey("users.id"))
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	recommendation_score = Column(Numeric(5, 2))
	created_at = Column(DateTime)
	user = relationship("User", back_populates="recommendation_history")


class SearchLog(Base):
	__tablename__ = "search_logs"
	id = Column(Integer, primary_key=True)
	user_id = Column(Integer, ForeignKey("users.id"))
	search_query = Column(Text)
	category_id = Column(Integer)
	type_id = Column(Integer)
	created_at = Column(DateTime)


class PolicyView(Base):
	__tablename__ = "policy_views"
	id = Column(Integer, primary_key=True)
	user_id = Column(Integer, ForeignKey("users.id"))
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	viewed_at = Column(DateTime)


class ClickEvent(Base):
	__tablename__ = "click_events"
	id = Column(Integer, primary_key=True)
	user_id = Column(Integer, ForeignKey("users.id"))
	policy_id = Column(Integer)
	click_type = Column(String(100))
	created_at = Column(DateTime)


class RecommendationLog(Base):
	__tablename__ = "recommendation_logs"
	id = Column(Integer, primary_key=True)
	user_id = Column(Integer, ForeignKey("users.id"))
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	recommendation_score = Column(Numeric(5, 2))
	algorithm_used = Column(String(100))
	created_at = Column(DateTime)
