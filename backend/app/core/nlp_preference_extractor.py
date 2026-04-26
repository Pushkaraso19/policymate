"""NLP preference extraction for recommendation personalization.

This module uses a CPU-friendly MiniLM sentence embedding model when available,
and gracefully falls back to keyword heuristics if model loading fails.
"""

from __future__ import annotations

import logging
import re
from functools import lru_cache
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

CITY_PATTERNS = [
	"mumbai", "pune", "delhi", "new delhi", "bengaluru", "bangalore", "hyderabad",
	"chennai", "kolkata", "ahmedabad", "jaipur", "lucknow", "surat", "nagpur",
]

SEMANTIC_PROMPTS: Dict[str, List[str]] = {
	"premium_weight": [
		"lowest premium", "cheap insurance", "affordable policy", "save yearly premium", "budget insurance",
	],
	"coverage_weight": [
		"high coverage", "maximum coverage", "strong protection", "higher sum insured", "comprehensive cover",
	],
	"reliability_weight": [
		"high claim settlement ratio", "reliable insurer", "trusted company", "good claim support", "fewer claim rejections",
	],
	"feature_weight": [
		"rich policy features", "useful benefits", "extra protection features", "best benefits", "strong inclusions",
	],
	"hospital_weight": [
		"cashless hospitals", "large hospital network", "network hospitals in city", "good hospitals", "city hospital access",
	],
	"addon_weight": [
		"useful add-ons", "riders and add-ons", "customizable policy", "optional add-on coverage",
	],
	"tax_weight": [
		"tax benefit", "section 80c", "tax saving policy", "income tax deduction", "save tax",
	],
	"family_weight": [
		"family policy", "for spouse and children", "parents cover", "family floater", "dependents coverage",
	],
	"senior_parent_priority": [
		"senior parents", "elderly parents", "old age protection", "parents medical cover", "senior citizen focus",
	],
}

KEYWORD_HINTS: Dict[str, List[str]] = {
	"premium_weight": ["cheap", "low premium", "affordable", "budget", "low cost", "economical", "inexpensive"],
	"coverage_weight": ["high coverage", "max coverage", "sum insured", "protection", "cover", "maximum cover", "comprehensive"],
	"reliability_weight": ["claim", "csr", "settlement", "reliable", "trusted", "support", "safe"],
	"feature_weight": ["feature", "benefit", "comprehensive", "inclusion", "best policy"],
	"hospital_weight": ["hospital", "cashless", "network hospital", "city hospital"],
	"addon_weight": ["addon", "rider", "top-up", "booster", "extra cover"],
	"tax_weight": ["tax", "80c", "deduction", "tax benefit", "tax saving"],
	"family_weight": ["family", "parents", "children", "spouse", "dependents", "kids", "wife", "husband"],
	"senior_parent_priority": ["senior", "elderly", "parents", "retired", "old age"],
}

# Structured intent keyword maps for the simplified intents API
_BUDGET_LOW   = ["cheap", "low premium", "affordable", "budget", "low cost", "economical", "inexpensive", "minimum premium"]
_BUDGET_HIGH  = ["high premium", "premium policy", "expensive", "top-tier", "luxury"]
_COV_HIGH     = ["high coverage", "max coverage", "maximum", "full cover", "comprehensive cover", "large sum insured", "high sum"]
_COV_LOW      = ["low coverage", "minimal cover", "basic plan", "small cover"]
_RISK_LOW     = ["safe", "stable", "low risk", "secure", "reliable", "conservative"]
_RISK_HIGH    = ["aggressive", "high risk", "growth", "investment"]
_FAMILY_KW    = ["family", "spouse", "children", "wife", "husband", "kids", "dependents", "parents"]

DEFAULT_WEIGHTS = {
	"affordability": 0.30,
	"coverage": 0.25,
	"suitability": 0.20,
	"provider_reliability": 0.15,
	"feature_match": 0.10,
	"hospital_network": 0.00,
	"addon_value": 0.00,
}


class NLPPreferenceExtractor:
	"""Extract semantic priorities from free-text preference queries."""

	def __init__(self, model_name: str = "sentence-transformers/all-MiniLM-L6-v2"):
		self.model_name = model_name
		self.model = None
		self.util = None
		self.model_mode = "keyword_fallback"
		self._load_model()

	def _load_model(self) -> None:
		try:
			from sentence_transformers import SentenceTransformer, util  # type: ignore

			self.model = SentenceTransformer(self.model_name, device="cpu")
			self.util = util
			self.model_mode = "minilm_sentence_transformer"
			logger.info("NLP preference extractor loaded model: %s", self.model_name)
		except Exception as exc:
			logger.warning(
				"Falling back to keyword preference extraction. Model load failed: %s",
				exc,
			)

	def _normalize_score(self, score: float) -> float:
		score = max(0.0, min(1.0, score))
		return round(score, 4)

	def _semantic_scores(self, text: str) -> Dict[str, float]:
		scores = {key: 0.0 for key in SEMANTIC_PROMPTS.keys()}
		if not self.model or not self.util:
			return scores

		query_embedding = self.model.encode(text, convert_to_tensor=True, normalize_embeddings=True)
		for dimension, prompts in SEMANTIC_PROMPTS.items():
			prompt_embeddings = self.model.encode(prompts, convert_to_tensor=True, normalize_embeddings=True)
			similarities = self.util.cos_sim(query_embedding, prompt_embeddings)[0]
			max_sim = float(similarities.max().item())
			# cosine similarity -> [0, 1]
			scores[dimension] = self._normalize_score((max_sim + 1.0) / 2.0)
		return scores

	def _keyword_scores(self, text: str) -> Dict[str, float]:
		lower = text.lower()
		out = {key: 0.0 for key in SEMANTIC_PROMPTS.keys()}
		for dimension, hints in KEYWORD_HINTS.items():
			hit_count = sum(1 for hint in hints if hint in lower)
			out[dimension] = self._normalize_score(min(1.0, hit_count / 3.0))
		return out

	def _extract_city(self, text: str) -> Optional[str]:
		lower = text.lower()
		for city in CITY_PATTERNS:
			if re.search(rf"\\b{re.escape(city)}\\b", lower):
				if city == "new delhi":
					return "Delhi"
				if city == "bangalore":
					return "Bengaluru"
				return city.title()
		return None

	def _dynamic_weights(self, interpreted: Dict[str, Any]) -> Dict[str, float]:
		city_boost = 0.20 if interpreted.get("city_preference") else 0.0
		senior_boost = float(interpreted.get("senior_parent_priority", 0.0))
		family_boost = float(interpreted.get("family_weight", 0.0))
		tax_weight = float(interpreted.get("tax_weight", 0.0))

		raw = {
			"affordability": float(interpreted.get("premium_weight", 0.0)) * 1.25,
			"coverage": float(interpreted.get("coverage_weight", 0.0)) * 1.2,
			"suitability": family_boost * 0.7 + senior_boost * 0.8,
			"provider_reliability": float(interpreted.get("reliability_weight", 0.0)) + senior_boost * 0.2,
			"feature_match": float(interpreted.get("feature_weight", 0.0)) + tax_weight * 0.45,
			"hospital_network": float(interpreted.get("hospital_weight", 0.0)) + city_boost + senior_boost * 0.15,
			"addon_value": float(interpreted.get("addon_weight", 0.0)) + tax_weight * 0.25 + family_boost * 0.2,
		}

		total = sum(v for v in raw.values() if v > 0)
		if total <= 0:
			return DEFAULT_WEIGHTS.copy()

		normalized = {key: round(max(0.0, value) / total, 4) for key, value in raw.items()}

		# Correct possible floating rounding drift so sum is exactly ~1.0.
		drift = round(1.0 - sum(normalized.values()), 4)
		if abs(drift) >= 0.0001:
			normalized["coverage"] = round(normalized["coverage"] + drift, 4)

		return normalized

	def extract_intents(self, text: str) -> Dict[str, Any]:
		"""Return a simplified, human-readable structured intent dict."""
		lower = (text or "").lower()

		# Budget
		if any(kw in lower for kw in _BUDGET_LOW):
			budget = "low"
		elif any(kw in lower for kw in _BUDGET_HIGH):
			budget = "high"
		else:
			budget = "medium"

		# Coverage
		if any(kw in lower for kw in _COV_HIGH):
			coverage = "high"
		elif any(kw in lower for kw in _COV_LOW):
			coverage = "low"
		else:
			coverage = "medium"

		# Risk
		if any(kw in lower for kw in _RISK_LOW):
			risk = "low"
		elif any(kw in lower for kw in _RISK_HIGH):
			risk = "high"
		else:
			risk = "medium"

		# Target
		target = "family" if any(kw in lower for kw in _FAMILY_KW) else "self"

		# Priority list
		priority: List[str] = []
		if budget == "low":
			priority.append("low_premium")
		if coverage == "high":
			priority.append("high_coverage")
		if risk == "low":
			priority.append("safe_insurer")
		if target == "family":
			priority.append("family_cover")
		if "tax" in lower or "80c" in lower:
			priority.append("tax_saving")
		if not priority:
			priority.append("balanced")

		return {
			"budget": budget,
			"coverage": coverage,
			"risk": risk,
			"target": target,
			"priority": priority,
		}

	def extract_preferences(self, custom_text: str) -> Dict[str, Any]:
		cleaned = (custom_text or "").strip()
		if not cleaned:
			return {
				"interpreted_preferences": {
					"premium_weight": 0.0,
					"coverage_weight": 0.0,
					"reliability_weight": 0.0,
					"feature_weight": 0.0,
					"hospital_weight": 0.0,
					"addon_weight": 0.0,
					"tax_weight": 0.0,
					"family_weight": 0.0,
					"city_preference": None,
					"senior_parent_priority": 0.0,
				},
				"dynamic_weights": DEFAULT_WEIGHTS.copy(),
				"extracted_city": None,
				"nlp_intents": None,
				"reasoning": "No custom recommendation text provided; default scoring weights applied.",
				"model_used": self.model_mode,
			}

		semantic = self._semantic_scores(cleaned)
		keyword = self._keyword_scores(cleaned)

		interpreted: Dict[str, Any] = {}
		for dimension in SEMANTIC_PROMPTS.keys():
			if self.model_mode == "keyword_fallback":
				combined = keyword.get(dimension, 0.0)
			else:
				combined = 0.7 * semantic.get(dimension, 0.0) + 0.3 * keyword.get(dimension, 0.0)
			interpreted[dimension] = self._normalize_score(combined)

		city_preference = self._extract_city(cleaned)
		interpreted["city_preference"] = city_preference

		# Boost explicit semantic family/senior intent from direct lexical signals.
		lower = cleaned.lower()
		if any(token in lower for token in ["parents", "family", "children", "spouse", "kids", "wife", "husband"]):
			interpreted["family_weight"] = self._normalize_score(max(interpreted["family_weight"], 0.55))
		if any(token in lower for token in ["senior", "elderly", "senior citizen"]):
			interpreted["senior_parent_priority"] = self._normalize_score(max(interpreted["senior_parent_priority"], 0.65))

		dynamic_weights = self._dynamic_weights(interpreted)
		nlp_intents = self.extract_intents(cleaned)

		reasoning = (
			"Preference extraction used semantic embeddings"
			if self.model_mode != "keyword_fallback"
			else "Preference extraction used keyword fallback"
		)
		reasoning += "; dynamic weights were normalized to sum to 1.0."

		return {
			"interpreted_preferences": interpreted,
			"dynamic_weights": dynamic_weights,
			"extracted_city": city_preference,
			"nlp_intents": nlp_intents,
			"reasoning": reasoning,
			"model_used": self.model_mode,
		}


@lru_cache(maxsize=1)
def get_preference_extractor() -> NLPPreferenceExtractor:
	return NLPPreferenceExtractor()
