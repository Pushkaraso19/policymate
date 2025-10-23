import { useState } from "react"
import { CheckCircle, XCircle } from "lucide-react"
import "../styles/Compare.css"

function Compare() {
  const [selectedPolicies] = useState([
    {
      id: 1,
      policyName: "Optima Restore",
      company: "HDFC ERGO",
      coverage: 500000,
      premium: 12000,
      csr: 96.5,
      features: ["No Claim Bonus", "Restore Benefit", "Unlimited E-Consultation", "Worldwide Coverage"],
      exclusions: ["Pre-existing for 2 years", "Cosmetic Surgery"],
    },
    {
      id: 2,
      policyName: "Star Comprehensive",
      company: "Star Health",
      coverage: 1000000,
      premium: 18500,
      csr: 89.3,
      features: ["Cashless Treatment", "Pre & Post Hospitalization", "Day Care Procedures", "Maternity Cover"],
      exclusions: ["Pre-existing for 3 years", "Dental Treatment"],
    },
    {
      id: 3,
      policyName: "Care Advantage",
      company: "Care Health",
      coverage: 750000,
      premium: 15000,
      csr: 92.1,
      features: ["Unlimited Automatic Recharge", "Modern Treatment", "Home Care Treatment", "Mental Health Cover"],
      exclusions: ["Pre-existing for 2 years", "Alternative Medicine"],
    },
  ])

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <div className="compare-page">
      <div className="container-wide">
        <div className="compare-header">
          <h1 className="page-title">Compare Policies</h1>
          <p className="page-description">Side-by-side comparison of your selected policies</p>
        </div>

        <div className="compare-table-wrapper">
          <table className="compare-table">
            <thead>
              <tr>
                <th className="compare-header-cell">Feature</th>
                {selectedPolicies.map((policy) => (
                  <th key={policy.id} className="compare-header-cell">
                    <div className="policy-header-content">
                      <h3>{policy.policyName}</h3>
                      <p>{policy.company}</p>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="compare-label-cell">Coverage Amount</td>
                {selectedPolicies.map((policy) => (
                  <td key={policy.id} className="compare-value-cell">
                    <strong>{formatCurrency(policy.coverage)}</strong>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="compare-label-cell">Annual Premium</td>
                {selectedPolicies.map((policy) => (
                  <td key={policy.id} className="compare-value-cell">
                    <strong>{formatCurrency(policy.premium)}</strong>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="compare-label-cell">Claim Settlement Ratio</td>
                {selectedPolicies.map((policy) => (
                  <td key={policy.id} className="compare-value-cell">
                    <span className="badge badge-success">{policy.csr}%</span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="compare-label-cell">Key Features</td>
                {selectedPolicies.map((policy) => (
                  <td key={policy.id} className="compare-value-cell">
                    <ul className="feature-list">
                      {policy.features.map((feature, index) => (
                        <li key={index}>
                          <CheckCircle size={16} />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="compare-label-cell">Exclusions</td>
                {selectedPolicies.map((policy) => (
                  <td key={policy.id} className="compare-value-cell">
                    <ul className="exclusion-list">
                      {policy.exclusions.map((exclusion, index) => (
                        <li key={index}>
                          <XCircle size={16} />
                          <span>{exclusion}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="compare-label-cell">Action</td>
                {selectedPolicies.map((policy) => (
                  <td key={policy.id} className="compare-value-cell">
                    <button className="btn btn-primary btn-sm btn-full">Select Policy</button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Compare
