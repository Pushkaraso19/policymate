from sqlalchemy import Column, DateTime, ForeignKey, Integer, Text
from sqlalchemy.orm import relationship

from app.db.database import Base


class ComparisonSession(Base):
	__tablename__ = "comparison_sessions"
	id = Column(Integer, primary_key=True)
	user_id = Column(Integer, ForeignKey("users.id"))
	created_at = Column(DateTime)
	comparison_data = Column(Text, nullable=True)
	user = relationship("User", back_populates="comparison_sessions")
	comparison_policies = relationship("ComparisonPolicy", back_populates="comparison",
									   cascade="all, delete-orphan")


class ComparisonPolicy(Base):
	__tablename__ = "comparison_policies"
	id = Column(Integer, primary_key=True)
	comparison_id = Column(Integer, ForeignKey("comparison_sessions.id"))
	policy_id = Column(Integer, ForeignKey("insurance_policies.id"))
	comparison = relationship("ComparisonSession", back_populates="comparison_policies")
	policy = relationship("InsurancePolicy")
