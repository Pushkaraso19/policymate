"""
Weighted Scoring Recommendation Engine
Uses the PostgreSQL insurance schema directly.
"""

from datetime import datetime, timezone
import logging
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import (
	Hospital,
	InsuranceCategory,
	InsurancePolicy,
	InsuranceType,
	NetworkHospital,
	RecommendationHistory,
	User,
)
from app.core.nlp_preference_extractor import get_preference_extractor
from app.core.gemini_nlp_extractor import (
	extract_basic_constraints,
	extract_nlp_constraints,
	generate_policy_explanations,
	has_meaningful_constraints,
	merge_constraint_outputs,
	normalize_nlp_text,
)

logger = logging.getLogger(__name__)


SLUG_TO_CATEGORY = {
	"health": "Health Insurance",
	"life": "Life Insurance",
	"vehicle": "Motor Insurance",
	"motor": "Motor Insurance",
	"travel": "Travel Insurance",
	"home": "Property Insurance",
	"property": "Property Insurance",
	"liability": "Liability Insurance",
	"business": "Business Insurance",
	"accident": "Personal Accident Insurance",
	"agriculture": "Agriculture Insurance",
	"cyber": "Cyber Insurance",
	"pet": "Pet Insurance",
	"gadget": "Gadget Insurance",
}

CATEGORY_TO_SLUG = {v: k for k, v in SLUG_TO_CATEGORY.items()}
class RecommendationEngine:
	WEIGHTS = {
		"affordability": 0.30,
		"coverage_adequacy": 0.25,
		"suitability": 0.20,
		"provider_reliability": 0.15,
		"feature_match": 0.10,
	}

	DEFAULT_DYNAMIC_WEIGHTS = {
		"affordability": 0.30,
		"coverage": 0.25,
		"suitability": 0.20,
		"provider_reliability": 0.15,
		"feature_match": 0.10,
		"hospital_network": 0.00,
		"addon_value": 0.00,
	}

	def __init__(self, db: Session):
		self.db = db

	@staticmethod
	def _normalize_key(value: Any) -> str:
		return str(value or "").strip().lower()

	@staticmethod
	def _normalize_values(value: Any) -> List[str]:
		if isinstance(value, (list, tuple, set)):
			items = value
		else:
			items = [value]
		return [str(item).strip().lower() for item in items if str(item).strip()]

	@staticmethod
	def _safe_average(values: List[Optional[float]]) -> Optional[float]:
		numeric = [float(value) for value in values if value is not None]
		if not numeric:
			return None
		return sum(numeric) / len(numeric)

	def _policy_specific_fallback_reasons(
		self,
		policy: InsurancePolicy,
		comparison_stats: Dict[str, Optional[float]],
		budget: Optional[float],
		coverage_needed: Optional[float],
	) -> List[str]:
		reasons: List[str] = []
		age = 30
		premium = self._base_premium(policy, age)
		coverage = self._coverage_amount(policy)
		company = policy.company
		csr = float(policy.claim_settlement_ratio or (company.claim_settlement_ratio if company else 0) or 0)
		rating = float(company.rating if company and company.rating is not None else 0)

		avg_premium = comparison_stats.get("premium_annual")
		avg_coverage = comparison_stats.get("coverage_amount")
		avg_csr = comparison_stats.get("claim_settlement_ratio")
		avg_rating = comparison_stats.get("rating")

		if premium is not None and avg_premium is not None:
			if premium < avg_premium * 0.9:
				reasons.append(f"Premium at Rs {premium:,.0f} is below the group average of Rs {avg_premium:,.0f}")
			elif premium > avg_premium * 1.1:
				reasons.append(f"Premium at Rs {premium:,.0f} is above the group average of Rs {avg_premium:,.0f}")
			else:
				reasons.append(f"Premium at Rs {premium:,.0f} is close to the category average of Rs {avg_premium:,.0f}")

		if coverage is not None and avg_coverage is not None:
			if coverage > avg_coverage * 1.1:
				reasons.append(f"Coverage of Rs {coverage:,.0f} is stronger than the group average of Rs {avg_coverage:,.0f}")
			elif coverage < avg_coverage * 0.9:
				reasons.append(f"Coverage of Rs {coverage:,.0f} is leaner than the group average of Rs {avg_coverage:,.0f}")
			else:
				reasons.append(f"Coverage of Rs {coverage:,.0f} sits near the category average of Rs {avg_coverage:,.0f}")

		if avg_csr is not None:
			if csr > avg_csr + 1:
				reasons.append(f"Claim settlement ratio {csr:.1f}% is higher than the group average of {avg_csr:.1f}%")
			elif csr < avg_csr - 1:
				reasons.append(f"Claim settlement ratio {csr:.1f}% is lower than the group average of {avg_csr:.1f}%")
			else:
				reasons.append(f"Claim settlement ratio {csr:.1f}% is close to the group average of {avg_csr:.1f}%")

		if avg_rating is not None:
			if rating > avg_rating + 0.1:
				reasons.append(f"Provider rating {rating:.1f}/5 is above the group average of {avg_rating:.1f}/5")
			elif rating < avg_rating - 0.1:
				reasons.append(f"Provider rating {rating:.1f}/5 is below the group average of {avg_rating:.1f}/5")
			else:
				reasons.append(f"Provider rating {rating:.1f}/5 is close to the group average of {avg_rating:.1f}/5")

		if budget is not None and premium is not None:
			if premium <= budget:
				reasons.append(f"Premium fits within your budget of Rs {budget:,.0f}")
			else:
				reasons.append(f"Premium exceeds your budget of Rs {budget:,.0f}")

		if coverage_needed is not None and coverage is not None:
			if coverage >= coverage_needed:
				reasons.append(f"Coverage meets your required amount of Rs {coverage_needed:,.0f}")
			else:
				reasons.append(f"Coverage is below your required amount of Rs {coverage_needed:,.0f}")

		return list(dict.fromkeys(reasons[:4]))


	def _premium_for_age(self, policy: InsurancePolicy, age: int) -> Optional[float]:
		for rule in sorted(policy.premium_rules, key=lambda item: item.age_min or 0):
			if not rule.premium_amount:
				continue
			lower = rule.age_min or 0
			upper = rule.age_max or 999
			if lower <= age <= upper:
				return float(rule.premium_amount)

		for rule in policy.premium_rules:
			if rule.premium_amount:
				return float(rule.premium_amount)
		return None

	def _coverage_amount(self, policy: InsurancePolicy) -> Optional[int]:
		for plan in policy.plans:
			if plan.coverage_amount:
				return int(plan.coverage_amount)
		if policy.coverage_max:
			return int(policy.coverage_max)
		if policy.coverage_min:
			return int(policy.coverage_min)
		return None

	def _base_premium(self, policy: InsurancePolicy, age: int) -> Optional[float]:
		premium = self._premium_for_age(policy, age)
		if premium is not None:
			return premium
		for plan in policy.plans:
			if plan.premium_amount is not None:
				return float(plan.premium_amount)
		return None

	def _policy_payload(self, policy: InsurancePolicy, age: int) -> Dict[str, Any]:
		premium_annual = self._base_premium(policy, age)
		coverage_amount = self._coverage_amount(policy)
		company = policy.company
		category_name = (
			policy.ins_type.category.name
			if policy.ins_type and policy.ins_type.category and policy.ins_type.category.name
			else ""
		)
		category_slug = CATEGORY_TO_SLUG.get(category_name, category_name.lower().replace(" ", "_") if category_name else "")
		rating = float(company.rating) if company and company.rating is not None else 4.0
		csr = float(policy.claim_settlement_ratio or (company.claim_settlement_ratio if company else 0) or 0)

		return {
			"id": policy.id,
			"name": policy.policy_name,
			"provider": company.company_name if company else "Unknown Provider",
			"category": category_slug,
			"coverage_amount": int(coverage_amount or 0),
			"premium_annual": float(premium_annual or 0),
			"premium_monthly": float((premium_annual / 12.0) if premium_annual else 0),
			"rating": rating,
			"claim_settlement_ratio": csr,
			"key_features": [f.feature_name for f in policy.features[:5] if f.feature_name],
		}

	def _score_affordability(self, policy: InsurancePolicy, budget: float, age: int, coverage_needed: Optional[float] = None) -> Tuple[float, str]:
		premium = self._premium_for_age(policy, age)
		base_coverage = self._coverage_amount(policy)

		# Adjust premium based on selected plan coverage if a plan meets the needed coverage
		adjusted_premium = premium
		if premium and base_coverage and coverage_needed:
			best_plan = None
			for plan in sorted(policy.plans, key=lambda p: p.coverage_amount or 0):
				if plan.coverage_amount and float(plan.coverage_amount) >= coverage_needed:
					best_plan = plan
					break
			if best_plan and best_plan.coverage_amount:
				if best_plan.premium_amount:
					adjusted_premium = float(best_plan.premium_amount)
				else:
					adjusted_premium = float(premium) * (float(best_plan.coverage_amount) / float(base_coverage))
			else:
				# If no plan explicitly meets it, assume linear scaling up to the requested amount for estimation
				adjusted_premium = float(premium) * (float(coverage_needed) / float(base_coverage))

		premium = adjusted_premium

		if premium is None:
			return 60, "Premium data unavailable"

		ratio = premium / budget if budget else 1.0
		if ratio <= 0.5:
			score = 100.0
		elif ratio <= 1.0:
			score = 100.0 - ((ratio - 0.5) / 0.5) * 20.0
		elif ratio <= 1.5:
			score = 80.0 - ((ratio - 1.0) / 0.5) * 40.0
		else:
			score = max(0.0, 40.0 - ((ratio - 1.5) / 0.5) * 20.0)
		return score, f"Premium Rs {premium:,.0f} compared to budget Rs {budget:,.0f}"

	def _score_coverage(self, policy: InsurancePolicy, coverage_needed: Optional[float]) -> Tuple[float, str]:
		coverage = self._coverage_amount(policy)
		if coverage is None:
			return 60, "Coverage data unavailable"
		if not coverage_needed:
			return 80, f"Coverage available up to Rs {coverage:,.0f}"

		ratio = coverage / coverage_needed
		if ratio >= 1.0:
			return 100, f"Coverage Rs {coverage:,.0f} meets required Rs {coverage_needed:,.0f}"
		if ratio >= 0.7:
			return 75, f"Coverage Rs {coverage:,.0f} mostly meets required Rs {coverage_needed:,.0f}"
		if ratio >= 0.4:
			return 50, f"Coverage Rs {coverage:,.0f} partially meets required Rs {coverage_needed:,.0f}"
		return 25, f"Coverage Rs {coverage:,.0f} below required Rs {coverage_needed:,.0f}"

	def _score_suitability(self, policy: InsurancePolicy, user: User) -> Tuple[float, str]:
		if user.age is None:
			return 70, "Age unavailable, eligibility assumed"

		minimum = policy.min_age or 0
		maximum = policy.max_age or 999
		if minimum <= user.age <= maximum:
			return 90, f"Age {user.age} within eligible range ({minimum}-{maximum})"
		return 20, f"Age {user.age} outside eligible range ({minimum}-{maximum})"

	def _score_reliability(self, policy: InsurancePolicy) -> Tuple[float, str]:
		company = policy.company
		csr = float(policy.claim_settlement_ratio or (company.claim_settlement_ratio if company else 90) or 90)
		rating = float(company.rating if company and company.rating is not None else 4)
		score = (csr / 100.0 * 50.0) + (rating / 5.0 * 50.0)
		return min(100, score), f"CSR {csr:.1f}% | Rating {rating:.1f}/5"

	def _score_features(self, policy: InsurancePolicy) -> Tuple[float, str]:
		feature_count = len(policy.features)
		if feature_count >= 6:
			return 100, f"{feature_count} key features"
		if feature_count >= 4:
			return 80, f"{feature_count} key features"
		if feature_count >= 2:
			return 65, f"{feature_count} key features"
		return 50, f"{feature_count} key features"

	def _score_hospital_network(self, policy: InsurancePolicy, city_preference: Optional[str]) -> Tuple[float, str]:
		total_network = (
			self.db.query(NetworkHospital)
			.filter(NetworkHospital.policy_id == policy.id)
			.count()
		)

		if total_network == 0:
			return 45, "No network hospital mapping data available"

		if city_preference:
			city_network = (
				self.db.query(NetworkHospital)
				.join(Hospital, NetworkHospital.hospital_id == Hospital.id)
				.filter(NetworkHospital.policy_id == policy.id)
				.filter(Hospital.city.isnot(None))
				.filter(Hospital.city.ilike(city_preference))
				.count()
			)
			if city_network > 0:
				score = min(100, 70 + city_network * 5)
				return score, f"{city_network} network hospitals matched in {city_preference}"
			return 40, f"No direct network hospital match in {city_preference}; {total_network} hospitals overall"

		if total_network >= 200:
			return 100, f"Large network: {total_network} hospitals"
		if total_network >= 100:
			return 85, f"Strong network: {total_network} hospitals"
		if total_network >= 40:
			return 70, f"Moderate network: {total_network} hospitals"
		return 55, f"Limited network: {total_network} hospitals"

	def _score_addons(self, policy: InsurancePolicy, tax_priority: float = 0.0) -> Tuple[float, str]:
		addon_count = len(policy.addons)
		tax_hit = any(
			(
				(feature.feature_name or "") + " " + (feature.feature_value or "")
			).lower().find("tax") >= 0
			for feature in policy.features
		)

		if addon_count >= 8:
			base_score = 100
		elif addon_count >= 5:
			base_score = 85
		elif addon_count >= 3:
			base_score = 70
		elif addon_count >= 1:
			base_score = 60
		else:
			base_score = 45

		if tax_priority > 0.35 and tax_hit:
			base_score = min(100, base_score + 15)
			return base_score, f"{addon_count} add-ons with tax-related benefit signals"

		return base_score, f"{addon_count} add-ons available"

	def _normalize_weights(self, candidate_weights: Dict[str, Any]) -> Dict[str, float]:
		base = self.DEFAULT_DYNAMIC_WEIGHTS.copy()
		for key in base:
			if key in candidate_weights:
				try:
					value = float(candidate_weights.get(key))
				except (TypeError, ValueError):
					continue
				base[key] = max(0.0, value)

		total = sum(base.values())
		if total <= 0:
			return self.DEFAULT_DYNAMIC_WEIGHTS.copy()
		return {k: round(v / total, 4) for k, v in base.items()}

	def _build_ai_enrichment(
		self,
		item: Dict[str, Any],
		user: User,
		budget: Optional[float],
		coverage_needed: Optional[float],
		comparison_stats: Optional[Dict[str, Optional[float]]] = None,
		nlp_intents: Optional[Dict[str, Any]] = None,
		gemini_constraints: Optional[Dict[str, Any]] = None,
		gemini_explanation: Optional[Dict[str, Any]] = None,
	) -> Dict[str, Any]:
		"""Generate human-readable reasons and tag badges for a scored policy."""
		policy = item["policy"]
		breakdown = item["breakdown"]
		score = item["total_score"]

		reasons: List[str] = []
		if gemini_explanation and gemini_explanation.get("reasons"):
			reasons = list(dict.fromkeys([str(reason).strip() for reason in gemini_explanation["reasons"] if str(reason).strip()]))
		else:
			reasons = self._policy_specific_fallback_reasons(
				policy=policy,
				comparison_stats=comparison_stats or {},
				budget=budget,
				coverage_needed=coverage_needed,
			)

		if not reasons:
			reasons = ["Strong overall match based on your profile"]

		# --- Tags ---
		premium = self._base_premium(policy, user.age or 30)
		affordability_tag = "High" if (budget and premium and premium <= budget * 0.7) else "Medium" if (budget and premium and premium <= budget) else "Low"
		coverage_val = self._coverage_amount(policy)
		coverage_tag = "Excellent" if (coverage_needed and coverage_val and coverage_val >= coverage_needed) else "Good"
		risk = getattr(user, "risk_appetite", None)
		risk_tag = "Strong" if (risk and score >= 75) else "Moderate"

		tags = {
			"affordability": affordability_tag,
			"coverage_match": coverage_tag,
			"risk_alignment": risk_tag,
		}

		return {"reasons": reasons, "tags": tags}

	def generate_recommendations(
		self,
		user: User,
		category_slug: str,
		budget: Optional[float] = None,
		coverage_needed: Optional[float] = None,
		priority: Optional[str] = None,
		query: Optional[str] = None,
		custom_text: Optional[str] = None,
		type_id: Optional[int] = None,
		top_n: int = 5,
	) -> Dict[str, Any]:
		category_name = SLUG_TO_CATEGORY.get(category_slug.lower(), category_slug)
		age = user.age or 30

		if budget is None and user.preferences and user.preferences.budget is not None:
			budget = float(user.preferences.budget)
		effective_budget = budget or 50000.0

		# ── Generic Filtering System ──
		filters = []
		
		# Always filter by category (directly or via type)
		if type_id:
			# Filter by specific type
			filters.append(InsurancePolicy.type_id == type_id)
			type_obj = self.db.query(InsuranceType).get(type_id)
			selected_type_name = type_obj.name if type_obj else "Unknown Type"
			subtype_applied = True
			selected_type_names = [selected_type_name]
		else:
			# Fallback to category name matching
			filters.append(InsuranceCategory.name == category_name)
			selected_type_name = "All Types"
			subtype_applied = False
			selected_type_names = []

		base_query = (
			self.db.query(InsurancePolicy)
			.join(InsuranceType, InsurancePolicy.type_id == InsuranceType.id)
			.join(InsuranceCategory, InsuranceType.category_id == InsuranceCategory.id)
		)

		if filters:
			base_query = base_query.filter(*filters)

		policies = base_query.all()

		# ── Logging ──
		logger.info(
			"Recommendation request: category=%s, type_id=%s, filters_applied=%s, results_count=%d",
			category_slug,
			type_id,
			bool(type_id),
			len(policies)
		)

		if not policies:
			filter_desc = f"type: {selected_type_name}" if subtype_applied else "category matching"
			raise ValueError(
				f"No policies found for {category_name} ({filter_desc}). "
				"Try selecting a different type or adjusting your preferences."
			)

		extractor_result = None
		dynamic_weights = self.DEFAULT_DYNAMIC_WEIGHTS.copy()
		custom_input = (custom_text or "").strip()
		if custom_input:
			try:
				extractor_result = get_preference_extractor().extract_preferences(custom_input)
				dynamic_weights = self._normalize_weights(extractor_result.get("dynamic_weights") or {})
			except Exception:
				logger.exception("Preference extraction failed; reverting to default weights")
				extractor_result = {
					"interpreted_preferences": None,
					"dynamic_weights": self.DEFAULT_DYNAMIC_WEIGHTS.copy(),
					"extracted_city": None,
					"reasoning": "NLP extraction failed; default scoring weights applied.",
					"model_used": "fallback_default",
				}

		extracted_city = extractor_result.get("extracted_city") if extractor_result else None
		interpreted_preferences = extractor_result.get("interpreted_preferences") if extractor_result else None
		tax_priority = float((interpreted_preferences or {}).get("tax_weight", 0.0)) if interpreted_preferences else 0.0

		# ── Hybrid NLP constraints (basic deterministic + Gemini) ─────────
		basic_constraints: Dict[str, Any] = {}
		gemini_constraints: Dict[str, Any] = {}
		final_constraints: Dict[str, Any] = {}
		if custom_input:
			normalized_custom_text = normalize_nlp_text(custom_input)
			try:
				basic_constraints = extract_basic_constraints(normalized_custom_text)
			except Exception:
				logger.warning("Basic constraint extraction failed; continuing")
				basic_constraints = {}

			try:
				gemini_constraints = extract_nlp_constraints(normalized_custom_text)
				logger.info("Gemini constraints extracted: %s", gemini_constraints)
			except Exception:
				logger.warning("Gemini constraint extraction failed; continuing without")
				gemini_constraints = {}

			final_constraints = merge_constraint_outputs(
				basic_constraints=basic_constraints,
				gemini_constraints=gemini_constraints,
			)

			if not has_meaningful_constraints(final_constraints):
				final_constraints = basic_constraints or {}

			# Mandatory NLP-stage logging for observability.
			logger.info("NLP INPUT: %s", normalized_custom_text)
			logger.info("GEMINI CONSTRAINTS: %s", gemini_constraints)
			logger.info("BASIC CONSTRAINTS: %s", basic_constraints)
			logger.info("FINAL CONSTRAINTS: %s", final_constraints)
			print("NLP INPUT:", normalized_custom_text)
			print("GEMINI CONSTRAINTS:", gemini_constraints)
			print("BASIC CONSTRAINTS:", basic_constraints)
			print("FINAL CONSTRAINTS:", final_constraints)

		if not final_constraints:
			final_constraints = {}

		g_constraints = (final_constraints.get("constraints") or {})
		exclude_companies = {c.lower() for c in (g_constraints.get("company_preferences") or {}).get("exclude", [])}
		include_companies = {c.lower() for c in (g_constraints.get("company_preferences") or {}).get("include", [])}

		# Override numeric constraints dynamically
		if g_constraints.get("budget_amount") is not None:
			budget = float(g_constraints.get("budget_amount"))
			effective_budget = budget
		if g_constraints.get("coverage_amount") is not None:
			coverage_needed = float(g_constraints.get("coverage_amount"))

		scored = []
		for policy in policies:
			# ── Filter: skip explicitly excluded companies ─────────────────
			if exclude_companies:
				company_name = (policy.company.company_name if policy.company else "").lower()
				if any(excl in company_name for excl in exclude_companies):
					logger.debug("Excluded policy %s (company: %s)", policy.policy_name, company_name)
					continue
			affordability_score, affordability_reason = self._score_affordability(policy, effective_budget, age, coverage_needed)
			coverage_score, coverage_reason = self._score_coverage(policy, coverage_needed)
			suitability_score, suitability_reason = self._score_suitability(policy, user)
			reliability_score, reliability_reason = self._score_reliability(policy)
			feature_score, feature_reason = self._score_features(policy)
			hospital_score, hospital_reason = self._score_hospital_network(policy, extracted_city)
			addon_score, addon_reason = self._score_addons(policy, tax_priority=tax_priority)

			if custom_input:
				total_score = (
					affordability_score * dynamic_weights["affordability"]
					+ coverage_score * dynamic_weights["coverage"]
					+ suitability_score * dynamic_weights["suitability"]
					+ reliability_score * dynamic_weights["provider_reliability"]
					+ feature_score * dynamic_weights["feature_match"]
					+ hospital_score * dynamic_weights["hospital_network"]
					+ addon_score * dynamic_weights["addon_value"]
				)
			else:
				total_score = (
					affordability_score * self.WEIGHTS["affordability"]
					+ coverage_score * self.WEIGHTS["coverage_adequacy"]
					+ suitability_score * self.WEIGHTS["suitability"]
					+ reliability_score * self.WEIGHTS["provider_reliability"]
					+ feature_score * self.WEIGHTS["feature_match"]
				)

			# ── Final constraint score boosts (hybrid NLP output) ───────────────────
			if final_constraints:
				company_name_lower = (policy.company.company_name if policy.company else "").lower()
				if include_companies and any(inc in company_name_lower for inc in include_companies):
					total_score = min(100.0, total_score + 8.0)
				if g_constraints.get("budget_preference") == "low":
					total_score = min(100.0, total_score + 5.0 * dynamic_weights.get("affordability", 0.30))
				if g_constraints.get("coverage_preference") == "high":
					total_score = min(100.0, total_score + 5.0 * dynamic_weights.get("coverage", 0.25))
				if g_constraints.get("risk_preference") == "low":
					total_score = min(100.0, total_score + 5.0 * dynamic_weights.get("provider_reliability", 0.15))

			scored.append(
				{
					"policy": policy,
					"total_score": round(total_score, 2),
					"breakdown": {
						"affordability": affordability_reason,
						"coverage": coverage_reason,
						"suitability": suitability_reason,
						"reliability": reliability_reason,
						"features": feature_reason,
						"hospital_network": hospital_reason,
						"addons": addon_reason,
					},
				}
			)

		scored.sort(key=lambda item: item["total_score"], reverse=True)
		top_policies = scored[:top_n]

		# ── NEW: Gemini Explainability & Score Adjustment Pass ──
		ai_explanations = {}
		comparison_stats = {
			"premium_annual": self._safe_average([self._policy_payload(item["policy"], age).get("premium_annual") for item in top_policies]),
			"coverage_amount": self._safe_average([self._policy_payload(item["policy"], age).get("coverage_amount") for item in top_policies]),
			"claim_settlement_ratio": self._safe_average([self._policy_payload(item["policy"], age).get("claim_settlement_ratio") for item in top_policies]),
			"rating": self._safe_average([self._policy_payload(item["policy"], age).get("rating") for item in top_policies]),
		}
		if custom_input:
			user_profile = {
				"age": age,
				"income": getattr(user, "income", None),
				"family_size": getattr(user, "family_size", getattr(user.preferences, "dependents", None) if user.preferences else None),
				"occupation": getattr(user, 'occupation', None),
				"risk_appetite": getattr(user, 'risk_appetite', None),
				"city": getattr(user, 'city', None),
			}
			policy_payloads = [self._policy_payload(item["policy"], age) for item in top_policies]
			
			logger.info("Calling generate_policy_explanations for top %d policies", len(top_policies))
			ai_explanations = generate_policy_explanations(
				user_profile, 
				custom_input, 
				policy_payloads,
				selected_type=selected_type_name
			)
			
			if ai_explanations:
				for item in top_policies:
					pid = item["policy"].id
					if pid in ai_explanations:
						adj = ai_explanations[pid].get("score_adjustment", 0.0)
						item["total_score"] = min(100.0, max(0.0, item["total_score"] + adj))
				
				# Re-sort after adjustments
				top_policies.sort(key=lambda item: item["total_score"], reverse=True)

		lines = [f"Top {len(top_policies)} {category_name} recommendations for you:", ""]
		recommended_policies = []
		for index, item in enumerate(top_policies, start=1):
			policy = item["policy"]
			company = policy.company

			base_premium = self._premium_for_age(policy, age)
			base_coverage = self._coverage_amount(policy)

			premium = base_premium
			coverage = base_coverage
			if base_premium and base_coverage and coverage_needed:
				best_plan = None
				for plan in sorted(policy.plans, key=lambda p: p.coverage_amount or 0):
					if plan.coverage_amount and float(plan.coverage_amount) >= coverage_needed:
						best_plan = plan
						break
				if best_plan and best_plan.coverage_amount:
					coverage = int(best_plan.coverage_amount)
					if best_plan.premium_amount:
						premium = float(best_plan.premium_amount)
					else:
						premium = float(base_premium) * (float(best_plan.coverage_amount) / float(base_coverage))
				else:
					premium = float(base_premium) * (float(coverage_needed) / float(base_coverage))
					coverage = int(coverage_needed)

			ai_data = self._build_ai_enrichment(
				item, user, budget, coverage_needed,
				comparison_stats=comparison_stats,
				nlp_intents=extractor_result.get("nlp_intents") if extractor_result else None,
				gemini_constraints=final_constraints or None,
				gemini_explanation=ai_explanations.get(policy.id)
			)
			payload = self._policy_payload(policy, age)
			payload["recommendation_score"] = item["total_score"]
			payload["match_score"] = round(item["total_score"])
			payload["rank"] = index
			payload["reasons"] = ai_data["reasons"]
			payload["tags"] = ai_data["tags"]
			payload["reasoning"] = item["breakdown"]
			recommended_policies.append(payload)

			lines.append(f"{index}. {policy.policy_name} - {company.company_name if company else 'Unknown Provider'}")
			lines.append(f"   {round(item['total_score'])}% match for your profile")
			lines.append(f"   Premium: {'Rs ' + format(premium, ',.0f') + '/year' if premium is not None else 'N/A'}")
			lines.append(f"   Coverage: {'Rs ' + format(coverage, ',.0f') if coverage is not None else 'N/A'}")
			for reason in ai_data["reasons"]:
				lines.append(f"   • {reason}")
			lines.append("")

		if budget is not None:
			lines.append(f"Budget considered: Rs {budget:,.0f}/year")
		if coverage_needed is not None:
			lines.append(f"Coverage sought: Rs {coverage_needed:,.0f}")
		if priority:
			lines.append(f"Priority: {priority}")
		if query:
			lines.append(f"Query: {query}")
		if custom_input:
			lines.append(f"Preference text: {custom_input}")
			if extracted_city:
				lines.append(f"Detected city preference: {extracted_city}")
		if subtype_applied and selected_type_names:
			lines.append(f"Subtype filter applied: {', '.join(selected_type_names)}")

		try:
			for item in top_policies:
				self.db.add(
					RecommendationHistory(
						user_id=user.id,
						policy_id=item["policy"].id,
						recommendation_score=item["total_score"],
						created_at=datetime.now(timezone.utc),
					)
				)
			self.db.commit()
		except Exception:
			self.db.rollback()
			logger.exception("Failed to persist recommendation history")

		metadata = {
			"interpreted_preferences": interpreted_preferences,
			"dynamic_weights": dynamic_weights if custom_input else None,
			"extracted_city": extracted_city,
			"type_id": type_id,
			"subtype_type_names": selected_type_names if subtype_applied else None,
			"reasoning": (
				extractor_result.get("reasoning")
				if extractor_result
				else "Default weighted scoring without NLP preference extraction."
			),
			"model_used": extractor_result.get("model_used") if extractor_result else None,
		}

		return {
			"report_id": f"rec-{user.id}-{datetime.now().strftime('%Y%m%d%H%M%S')}",
			"recommendations": "\n".join(lines),
			"recommended_policies": recommended_policies,
			"reasoning": (
				"Dynamic weighted scoring from NLP preferences"
				if custom_input
				else "Weighted scoring: affordability 30% | coverage 25% | suitability 20% | provider reliability 15% | feature match 10%"
			),
			"total_policies_analyzed": len(policies),
			"metadata": metadata,
			"interpreted_preferences": metadata["interpreted_preferences"],
			"dynamic_weights": metadata["dynamic_weights"],
			"extracted_city": metadata["extracted_city"],
			"nlp_intents": extractor_result.get("nlp_intents") if extractor_result else None,
			"gemini_constraints": final_constraints or None,
			"selected_type": selected_type_name,
		}
