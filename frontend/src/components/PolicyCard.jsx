import React from 'react';
import { ArrowRight, Bookmark, Star } from 'lucide-react';
import '@/styles/policy-card.css';

const PolicyCard = ({
  policy,
  onViewDetails,
  onToggleSave,
  isSaved = false,
  showSaveButton = true,
  viewLabel = 'View details',
  testIdPrefix = 'policy-card',
}) => {
  const handleViewDetails = (event) => {
    event.stopPropagation();
    onViewDetails?.(policy, event);
  };

  const handleToggleSave = (event) => {
    event.stopPropagation();
    onToggleSave?.(policy);
  };

  return (
    <article className="pm-policy-card-shell" data-testid={`${testIdPrefix}-${policy.id}`}>
      <div className="pm-policy-card-head">
        <span className="pm-policy-card-category">{policy.category || 'General'}</span>
        <div className="pm-policy-card-head-actions">
          <span className="pm-policy-card-rating">
            <Star className="h-3 w-3 pm-policy-card-rating-icon" />
            {Number(policy.rating || 0).toFixed(1)}/5
          </span>
          {showSaveButton ? (
            <button
              type="button"
              className={`pm-policy-card-save-btn ${isSaved ? 'is-saved' : ''}`}
              aria-label={isSaved ? 'Remove from saved policies' : 'Save policy'}
              onClick={handleToggleSave}
              data-testid={`${testIdPrefix}-save-${policy.id}`}
            >
              <Bookmark className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      <h3 className="pm-policy-card-name">{policy.name}</h3>
      <p className="pm-policy-card-provider">{policy.provider}</p>

      <div className="pm-policy-card-metrics">
        <div className="pm-policy-card-metric">
          <p className="pm-policy-card-metric-label">Coverage</p>
          <p className="pm-policy-card-metric-value">₹{Number(policy.coverage_amount || 0).toLocaleString()}</p>
        </div>
        <div className="pm-policy-card-divider" />
        <div className="pm-policy-card-metric">
          <p className="pm-policy-card-metric-label">Premium/yr</p>
          <p className="pm-policy-card-metric-value pm-policy-card-metric-accent">₹{Number(policy.premium_annual || 0).toLocaleString()}</p>
        </div>
        <div className="pm-policy-card-divider" />
        <div className="pm-policy-card-metric">
          <p className="pm-policy-card-metric-label">Settlement Ratio</p>
          <p className="pm-policy-card-metric-value">
            {policy.claim_settlement_ratio != null ? `${Number(policy.claim_settlement_ratio).toFixed(1)}%` : 'N/A'}
          </p>
        </div>
      </div>

      <button
        type="button"
        className="pm-policy-card-cta"
        onClick={handleViewDetails}
        data-testid={`${testIdPrefix}-details-${policy.id}`}
      >
        {viewLabel} <ArrowRight className="h-3 w-3 pm-policy-card-cta-icon" />
      </button>
    </article>
  );
};

export default PolicyCard;
