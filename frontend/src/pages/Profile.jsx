import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { User, Heart, DollarSign, TrendingUp } from "lucide-react"
import "../styles/Profile.css"

function Profile() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    age: "",
    gender: "",
    familySize: "",
    jobType: "",
    healthCondition: "",
    budget: "",
    riskAppetite: "medium",
    policyType: "health",
  })

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Store profile data
    localStorage.setItem("userProfile", JSON.stringify(formData))

    // Navigate to recommendations
    navigate("/recommendations")
  }

  return (
    <div className="profile-page">
      <div className="container">
        <div className="profile-header">
          <h1 className="page-title">Create Your Profile</h1>
          <p className="page-description">Tell us about yourself to get personalized insurance recommendations</p>
        </div>

        <form onSubmit={handleSubmit} className="profile-form">
          <div className="form-section">
            <div className="form-section-header">
              <User size={24} />
              <h2 className="form-section-title">Personal Information</h2>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Age</label>
                <input
                  type="number"
                  name="age"
                  className="form-input"
                  placeholder="Enter your age"
                  value={formData.age}
                  onChange={handleChange}
                  required
                  min="18"
                  max="100"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Gender</label>
                <select name="gender" className="form-select" value={formData.gender} onChange={handleChange} required>
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Family Size</label>
                <input
                  type="number"
                  name="familySize"
                  className="form-input"
                  placeholder="Number of family members"
                  value={formData.familySize}
                  onChange={handleChange}
                  required
                  min="1"
                  max="20"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Job Type</label>
                <select
                  name="jobType"
                  className="form-select"
                  value={formData.jobType}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select job type</option>
                  <option value="salaried">Salaried</option>
                  <option value="self-employed">Self Employed</option>
                  <option value="business">Business Owner</option>
                  <option value="student">Student</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-header">
              <Heart size={24} />
              <h2 className="form-section-title">Health & Preferences</h2>
            </div>

            <div className="form-group">
              <label className="form-label">Health Condition</label>
              <select
                name="healthCondition"
                className="form-select"
                value={formData.healthCondition}
                onChange={handleChange}
                required
              >
                <option value="">Select health condition</option>
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="pre-existing">Pre-existing Conditions</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Policy Type</label>
              <div className="radio-group">
                <label className="radio-label">
                  <input
                    type="radio"
                    name="policyType"
                    value="health"
                    checked={formData.policyType === "health"}
                    onChange={handleChange}
                  />
                  <span>Health Insurance</span>
                </label>
                <label className="radio-label">
                  <input
                    type="radio"
                    name="policyType"
                    value="life"
                    checked={formData.policyType === "life"}
                    onChange={handleChange}
                  />
                  <span>Life Insurance</span>
                </label>
                <label className="radio-label">
                  <input
                    type="radio"
                    name="policyType"
                    value="vehicle"
                    checked={formData.policyType === "vehicle"}
                    onChange={handleChange}
                  />
                  <span>Vehicle Insurance</span>
                </label>
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-header">
              <DollarSign size={24} />
              <h2 className="form-section-title">Budget & Risk</h2>
            </div>

            <div className="form-group">
              <label className="form-label">Annual Budget (₹)</label>
              <input
                type="number"
                name="budget"
                className="form-input"
                placeholder="Enter your budget"
                value={formData.budget}
                onChange={handleChange}
                required
                min="1000"
                step="1000"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Risk Appetite</label>
              <select
                name="riskAppetite"
                className="form-select"
                value={formData.riskAppetite}
                onChange={handleChange}
                required
              >
                <option value="low">Low - Maximum Coverage</option>
                <option value="medium">Medium - Balanced</option>
                <option value="high">High - Cost Optimized</option>
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary btn-lg">
              <TrendingUp size={20} />
              Get Recommendations
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Profile
