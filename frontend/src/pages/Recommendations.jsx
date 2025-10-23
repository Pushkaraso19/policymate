import { useEffect, useState } from "react"
import { Download, Sparkles } from "lucide-react"
import PolicyCard from "../components/PolicyCard"
import "../styles/Recommendations.css"

function Recommendations() {
  const [profile, setProfile] = useState(null)
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const savedProfile = localStorage.getItem("userProfile")
    if (savedProfile) {
      setProfile(JSON.parse(savedProfile))
      fetchRecommendations(JSON.parse(savedProfile))
    } else {
      setLoading(false)
    }
  }, [])

  const fetchRecommendations = async (profileData) => {
    setLoading(true)

    // Simulate API call
    setTimeout(() => {
      setRecommendations([
        {
          id: 1,
          policyName: "Optima Restore",
          company: "HDFC ERGO",
          type: "health",
          coverage: 500000,
          premium: 12000,
          csr: 96.5,
          features: ["No Claim Bonus", "Restore Benefit", "Unlimited E-Consultation", "Worldwide Coverage"],
          score: 95,
          reasoning: "Best match for your age group and family size with excellent CSR",
        },
        {
          id: 2,
          policyName: "Star Comprehensive",
          company: "Star Health",
          type: "health",
          coverage: 1000000,
          premium: 18500,
          csr: 89.3,
          features: ["Cashless Treatment", "Pre & Post Hospitalization", "Day Care Procedures", "Maternity Cover"],
          score: 91,
          reasoning: "Higher coverage with comprehensive benefits within your budget",
        },
        {
          id: 3,
          policyName: "Care Advantage",
          company: "Care Health",
          type: "health",
          coverage: 750000,
          premium: 15000,
          csr: 92.1,
          features: ["Unlimited Automatic Recharge", "Modern Treatment", "Home Care Treatment"],
          score: 88,
          reasoning: "Balanced coverage and premium with innovative features",
        },
      ])
      setLoading(false)
    }, 1500)
  }

  const handleExportPDF = () => {
    alert("PDF export functionality will be implemented with backend integration")
  }

  if (loading) {
    return (
      <div className="recommendations-page">
        <div className="container">
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Analyzing your profile and finding the best policies...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="recommendations-page">
        <div className="container">
          <div className="empty-state">
            <Sparkles size={48} />
            <h3>No Profile Found</h3>
            <p>Please create your profile first to get recommendations</p>
            <a href="/" className="btn btn-primary">
              Create Profile
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="recommendations-page">
      <div className="container-wide">
        <div className="recommendations-header">
          <div>
            <h1 className="page-title">Your Personalized Recommendations</h1>
            <p className="page-description">
              Based on your profile, we found {recommendations.length} policies that match your needs
            </p>
          </div>
          <button className="btn btn-secondary" onClick={handleExportPDF}>
            <Download size={20} />
            Export PDF
          </button>
        </div>

        <div className="profile-summary card">
          <h3 className="summary-title">Your Profile</h3>
          <div className="summary-grid">
            <div className="summary-item">
              <span className="summary-label">Age</span>
              <span className="summary-value">{profile.age} years</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Family Size</span>
              <span className="summary-value">{profile.familySize} members</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Budget</span>
              <span className="summary-value">₹{Number.parseInt(profile.budget).toLocaleString("en-IN")}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Policy Type</span>
              <span className="summary-value">{profile.policyType}</span>
            </div>
          </div>
        </div>

        <div className="recommendations-list">
          {recommendations.map((policy, index) => (
            <div key={policy.id} className="recommendation-item">
              <div className="recommendation-rank">
                <div className="rank-badge">#{index + 1}</div>
                <div className="rank-label">Recommended</div>
              </div>
              <PolicyCard policy={policy} />
              <div className="recommendation-reasoning">
                <h4>Why this policy?</h4>
                <p>{policy.reasoning}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Recommendations
