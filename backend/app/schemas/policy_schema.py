from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class RecommendationUserRequirements(BaseModel):
	"""Flexible user input payload for recommendations.

	Allows category-specific custom fields while documenting common keys.
	"""

	model_config = ConfigDict(extra="allow")

	category: Optional[str] = None
	query: Optional[str] = None
	budget: Optional[float] = None
	coverage_needed: Optional[float] = None
	priority: Optional[str] = None
	custom_recommendation_text: Optional[str] = None
	custom_text: Optional[str] = None

	# Known subtype selectors (kept optional for backward compatibility)
	vehicle_type: Optional[str] = None
	property_type: Optional[str] = None

	# Generic extension point for future categories
	subtype_filters: Optional[Dict[str, Any]] = None
	type_id: Optional[int] = None


class RecommendationRequest(BaseModel):
	user_requirements: Optional[RecommendationUserRequirements] = None
	category: Optional[str] = None
	metadata: Optional[Dict[str, Any]] = None
	custom_recommendation_text: Optional[str] = None
	custom_text: Optional[str] = None

	# Optional top-level subtype fields
	vehicle_type: Optional[str] = None
	property_type: Optional[str] = None
	subtype_filters: Optional[Dict[str, Any]] = None
	type_id: Optional[int] = None


class ComparisonCreate(BaseModel):
	policy_ids: List[int]
	comparison_name: str
	comparison_data: Optional[Dict[str, Any]] = None


class EligibilityResponse(BaseModel):
	min_age: Optional[int] = None
	max_age: Optional[int] = None


class CompanyResponse(BaseModel):
	name: str
	claim_settlement_ratio: Optional[float] = None


class PolicyAddonResponse(BaseModel):
	name: Optional[str] = None
	description: Optional[str] = None
	price: Optional[float] = None


class PolicyPlanResponse(BaseModel):
	name: Optional[str] = None
	coverage: Optional[int] = None
	premium: Optional[float] = None
	tenure: Optional[int] = None
	deductible: Optional[int] = None


class PolicyFeatureResponse(BaseModel):
	name: Optional[str] = None
	value: Optional[str] = None


class PremiumRuleResponse(BaseModel):
	age_min: Optional[int] = None
	age_max: Optional[int] = None
	premium_amount: Optional[float] = None
	risk_factor: Optional[str] = None


class PolicyReviewResponse(BaseModel):
	user_name: Optional[str] = None
	rating: Optional[int] = None
	review_text: Optional[str] = None
	created_at: Optional[str] = None


class PolicyDocumentResponse(BaseModel):
	type: Optional[str] = None
	url: Optional[str] = None


class PolicyResponse(BaseModel):
	id: int
	name: str
	provider: str
	category: str
	coverage_amount: Optional[int] = None
	premium_monthly: Optional[float] = None
	premium_annual: Optional[float] = None
	key_features: List[Optional[str]] = Field(default_factory=list)
	eligibility: EligibilityResponse
	description: str
	rating: Optional[float] = None
	claim_settlement_ratio: Optional[float] = None
	company: CompanyResponse

	terms_url: Optional[str] = None
	coverage_max: Optional[int] = None
	tenure_min: Optional[int] = None
	tenure_max: Optional[int] = None
	type: Optional[str] = None
	addons: Optional[List[PolicyAddonResponse]] = None
	plans: Optional[List[PolicyPlanResponse]] = None
	features: Optional[List[PolicyFeatureResponse]] = None
	premium_rules: Optional[List[PremiumRuleResponse]] = None
	reviews: Optional[List[PolicyReviewResponse]] = None
	documents: Optional[List[PolicyDocumentResponse]] = None
	network_hospitals_available: Optional[bool] = None

	recommendation_score: Optional[float] = None
	recommended_at: Optional[str] = None
	viewed_at: Optional[str] = None
	saved_at: Optional[str] = None


class PaginatedPolicyResponse(BaseModel):
	data: List[PolicyResponse]
	total: int
	page: int
	total_pages: int


class HospitalResponse(BaseModel):
	id: int
	name: str
	city: Optional[str] = None
	state: Optional[str] = None


class PolicyHospitalsResponse(BaseModel):
	hospital_count: int
	hospitals: List[HospitalResponse]


class ComparisonCreateResponse(BaseModel):
	id: int
	message: str


class ComparisonItemResponse(BaseModel):
	id: int
	comparison_name: str
	policy_ids: List[int]
	created_at: Optional[str] = None


class ComparisonHistoryItemResponse(ComparisonItemResponse):
	policies: List[PolicyResponse]
	comparison_data: Optional[Dict[str, Any]] = None


class ComparisonDetailResponse(BaseModel):
	comparison: ComparisonItemResponse
	policies: List[PolicyResponse]


class DeleteComparisonResponse(BaseModel):
	message: str
	id: int


class CategoryTypeOption(BaseModel):
	id: Optional[int] = None
	name: str
	description: Optional[str] = None
	slug: Optional[str] = None


class CategoryResponse(BaseModel):
	id: int
	name: str
	slug: str
	description: Optional[str] = None
	structured_fields: Optional[List[Dict[str, Any]]] = None
	custom_field: Optional[Dict[str, Any]] = None
	types: Optional[List[CategoryTypeOption]] = None


class CategoryFormSchemaResponse(BaseModel):
	category: CategoryResponse
	type_options: List[CategoryTypeOption]
	title: str
	structured_fields: List[Dict[str, Any]]
	custom_field: Optional[Dict[str, Any]] = None
	schema_source: str


class RecommendationContextResponse(BaseModel):
	report_id: str
	response_mode: str
	chat_intent: str
	recommendations: str
	recommended_policies: List[Dict[str, Any]]
	reasoning: str
	total_policies_analyzed: int
