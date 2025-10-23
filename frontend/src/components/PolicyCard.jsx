import { Shield, TrendingUp, CheckCircle } from "lucide-react"
import "../styles/PolicyCard.css"

function PolicyCard({ policy }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const getScoreColor = (score) => {
    if (score >= 90) return "score-excellent"
    if (score >= 80) return "score-good"
    if (score >= 70) return "score-fair"
    return "score-poor"
  }

  return (
    <div className="policy-card card">
      <div className="policy-header">
        <div className="policy-company">
          <Shield size={20} />
          <span>{policy.company}</span>
        </div>
        <div className={`policy-score ${getScoreColor(policy.score)}`}>
          <TrendingUp size={16} />
          <span>{policy.score}</span>
        </div>
      </div>

      <h3 className="policy-name">{policy.policyName}</h3>

      <div className="policy-type">
        <span className="badge badge-primary">{policy.type}</span>
      </div>

      <div className="policy-details">
        <div className="policy-detail-item">
          <span className="detail-label">Coverage</span>
          <span className="detail-value">{formatCurrency(policy.coverage)}</span>
        </div>
        <div className="policy-detail-item">
          <span className="detail-label">Premium</span>
          <span className="detail-value">{formatCurrency(policy.premium)}/year</span>
        </div>
        <div className="policy-detail-item">
          <span className="detail-label">CSR</span>
          <span className="detail-value">{policy.csr}%</span>
        </div>
      </div>

      <div className="policy-features">
        <h4 className="features-title">Key Features</h4>
        <ul className="features-list">
          {policy.features.slice(0, 3).map((feature, index) => (
            <li key={index} className="feature-item">
              <CheckCircle size={16} />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <button className="btn btn-primary btn-full">View Details</button>
    </div>
  )
}

export default PolicyCard
