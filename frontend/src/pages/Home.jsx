import React, { useState } from 'react';
import { TrendingUp, ArrowLeft, ArrowRight, Download } from 'lucide-react';
import { Stepper, Step } from 'react-form-stepper';
import PolicyCard from '../components/PolicyCard';
import '../styles/Home.css';
import "../styles/Recommendations.css";
import "../styles/Profile.css";

// Step 1: Policy & Basics
const PolicyBasicsStep = ({ formData, handleChange, validate, nextStep }) => {
  const handleNext = () => {
    if (validate()) {
      nextStep();
    }
  };

  return (
    <div className="step-container">
      <div className="step-content">
        <div className="step-panel">
          <div className="step-header">
            <h2 className="step-heading">Policy & Basics</h2>
            <p className="step-description">Choose your insurance type and provide basic information</p>
          </div>
          
          {/* Policy Type */}
          <div className="form-group form-group-full policy-type-section">
            <div className="policy-type-inner">
              <div className="policy-type-header">
                <label className="form-label">Insurance Type</label>
                <p className="form-help">Choose the type of insurance you're looking for</p>
              </div>
              <div className="policy-type-options radio-group-inline">
                <label className="radio-label-inline">
                  <input
                    type="radio"
                    name="policyType"
                    value="health"
                    checked={formData.policyType === "health"}
                    onChange={handleChange}
                  />
                  <span>Health Insurance</span>
                </label>
                <label className="radio-label-inline">
                  <input
                    type="radio"
                    name="policyType"
                    value="life"
                    checked={formData.policyType === "life"}
                    onChange={handleChange}
                  />
                  <span>Life Insurance</span>
                </label>
                <label className="radio-label-inline">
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

          {/* Basic Details */}
          <div className="field-group">
            <h4 className="field-group-title">Basic Details</h4>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Your Age</label>
                <input
                  type="number"
                  name="age"
                  className="form-input"
                  placeholder="e.g., 28"
                  value={formData.age}
                  onChange={handleChange}
                  required
                  min="18"
                  max="100"
                />
                <p className="form-help">Age affects premium calculations</p>
              </div>

              <div className="form-group">
                <label className="form-label">Gender</label>
                <select name="gender" className="form-select" value={formData.gender} onChange={handleChange} required>
                  <option value="">Select your gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                <p className="form-help">Required for accurate premium calculation</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="wizard-navigation">
        <div className="nav-spacer"></div>
        <button 
          type="button" 
          className="btn btn-primary" 
          onClick={handleNext}
          disabled={!validate()}
        >
          Next
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
};

// Step 2: Personal & Health/Vehicle Details
const PersonalDetailsStep = ({ formData, handleChange, validate, nextStep, previousStep }) => {
  const handleNext = () => {
    if (validate()) {
      nextStep();
    }
  };

  return (
    <div className="step-container">
      <div className="step-content">
        <div className="step-panel">
          <div className="step-header">
            <h2 className="step-heading">Personal & {formData.policyType === 'vehicle' ? 'Vehicle' : 'Health'} Details</h2>
            <p className="step-description">Provide additional details for personalized recommendations</p>
          </div>
          
          <div className="field-group">
            <h4 className="field-group-title">Personal Information</h4>
            <div className="form-grid">
              {(formData.policyType === 'health' || formData.policyType === 'life') && (
                <div className="form-group">
                  <label className="form-label">Family Size</label>
                  <input
                    type="number"
                    name="familySize"
                    className="form-input"
                    placeholder="e.g., 4 members"
                    value={formData.familySize}
                    onChange={handleChange}
                    required
                    min="1"
                    max="20"
                  />
                  <p className="form-help">Include yourself and dependents</p>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Employment Status</label>
                <select
                  name="jobType"
                  className="form-select"
                  value={formData.jobType}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select employment status</option>
                  <option value="salaried">Salaried Employee</option>
                  <option value="self-employed">Self Employed / Freelancer</option>
                  <option value="business">Business Owner</option>
                  <option value="student">Student</option>
                  <option value="retired">Retired</option>
                  <option value="homemaker">Homemaker</option>
                </select>
                <p className="form-help">Helps determine risk profile and eligibility</p>
              </div>
            </div>
          </div>

          {/* Health-specific fields */}
          {(formData.policyType === 'health' || formData.policyType === 'life') && (
            <div className="field-group">
              <h4 className="field-group-title">Health Information</h4>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Current Health Status</label>
                  <select
                    name="healthCondition"
                    className="form-select"
                    value={formData.healthCondition}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select your health status</option>
                    <option value="excellent">Excellent - No health issues</option>
                    <option value="good">Good - Minor issues under control</option>
                    <option value="fair">Fair - Some health concerns</option>
                    <option value="pre-existing">Pre-existing Medical Conditions</option>
                  </select>
                  <p className="form-help">Honest disclosure helps avoid claim rejections</p>
                </div>

                {formData.policyType === 'life' && (
                  <div className="form-group">
                    <label className="form-label">Smoking Status</label>
                    <select
                      name="smokingStatus"
                      className="form-select"
                      value={formData.smokingStatus}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select smoking status</option>
                      <option value="never">Never smoked</option>
                      <option value="former">Former smoker (quit 2+ years ago)</option>
                      <option value="occasional">Occasional smoker</option>
                      <option value="regular">Regular smoker</option>
                    </select>
                    <p className="form-help">Affects life insurance premiums significantly</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Vehicle-specific fields */}
          {formData.policyType === 'vehicle' && (
            <div className="field-group">
              <h4 className="field-group-title">Vehicle Information</h4>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Vehicle Type</label>
                  <select
                    name="vehicleType"
                    className="form-select"
                    value={formData.vehicleType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select vehicle type</option>
                    <option value="car">Car / Hatchback</option>
                    <option value="suv">SUV / MUV</option>
                    <option value="bike">Motorcycle / Scooter</option>
                    <option value="commercial">Commercial Vehicle</option>
                  </select>
                  <p className="form-help">Type of vehicle you want to insure</p>
                </div>

                <div className="form-group">
                  <label className="form-label">Vehicle Age</label>
                  <input
                    type="number"
                    name="vehicleAge"
                    className="form-input"
                    placeholder="e.g., 3 years"
                    value={formData.vehicleAge}
                    onChange={handleChange}
                    required
                    min="0"
                    max="30"
                  />
                  <p className="form-help">Age of your vehicle in years</p>
                </div>

                <div className="form-group">
                  <label className="form-label">Driving History</label>
                  <select
                    name="drivingHistory"
                    className="form-select"
                    value={formData.drivingHistory}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select driving history</option>
                    <option value="excellent">Excellent - No claims/violations</option>
                    <option value="good">Good - Minor violations</option>
                    <option value="average">Average - Some claims history</option>
                    <option value="poor">Poor - Multiple claims/violations</option>
                  </select>
                  <p className="form-help">Your driving experience and record</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="wizard-navigation">
        <button type="button" className="btn btn-secondary" onClick={previousStep}>
          <ArrowLeft size={20} />
          Back
        </button>
        <div className="nav-spacer"></div>
        <button 
          type="button" 
          className="btn btn-primary" 
          onClick={handleNext}
          disabled={!validate()}
        >
          Next
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
};

// Step 3: Financial & Submission
const FinancialStep = ({ formData, handleChange, handleSubmit, loading, validate, previousStep }) => {
  const handleFinalSubmit = () => {
    if (validate()) {
      handleSubmit();
    }
  };

  return (
    <div className="step-container">
      <div className="step-content">
        <div className="step-panel">
          <div className="step-header">
            <h2 className="step-heading">Financial Preferences</h2>
            <p className="step-description">Set your budget and coverage preferences</p>
          </div>
          
          <div className="field-group">
            <h4 className="field-group-title">Budget & Coverage</h4>
            <div className="form-grid">
              <div className="form-group col-span-3">
                <label className="form-label">Annual Budget (₹)</label>
                <input
                  type="number"
                  name="budget"
                  className="form-input"
                  placeholder={
                    formData.policyType === 'health' ? 'e.g., ₹15,000' :
                    formData.policyType === 'life' ? 'e.g., ₹25,000' :
                    'e.g., ₹8,000'
                  }
                  value={formData.budget}
                  onChange={handleChange}
                  required
                  min="1000"
                  step="1000"
                />
                <p className="form-help">
                  {formData.policyType === 'health' && 'How much can you spend yearly on health insurance premiums?'}
                  {formData.policyType === 'life' && 'What\'s your preferred annual premium for life insurance?'}
                  {formData.policyType === 'vehicle' && 'Your budget for vehicle insurance premium per year?'}
                </p>
              </div>

              <div className="form-group col-span-3">
                <label className="form-label">Coverage Preference</label>
                <select
                  name="riskAppetite"
                  className="form-select"
                  value={formData.riskAppetite}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select coverage preference</option>
                  <option value="low">Maximum Coverage - Higher premium, comprehensive protection</option>
                  <option value="medium">Balanced - Moderate premium, good coverage</option>
                  <option value="high">Cost Optimized - Lower premium, essential coverage</option>
                </select>
                <p className="form-help">Balance between premium cost and coverage amount</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="wizard-navigation">
        <button type="button" className="btn btn-secondary" onClick={previousStep}>
          <ArrowLeft size={20} />
          Back
        </button>
        <div className="nav-spacer"></div>
        <button 
          type="button" 
          className="btn btn-primary" 
          onClick={handleFinalSubmit}
          disabled={!validate() || loading}
        >
          <TrendingUp size={20} />
          {loading ? "Analyzing..." : "Get My Recommendations"}
        </button>
      </div>
    </div>
  );
};

function Home() {
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(true)
  const [currentStep, setCurrentStep] = useState(0)

  const [formData, setFormData] = useState({
    age: "",
    gender: "",
    familySize: "",
    jobType: "",
    healthCondition: "",
    budget: "",
    riskAppetite: "",
    policyType: "",
    // Dynamic fields based on insurance type
    vehicleType: "",
    vehicleAge: "",
    drivingHistory: "",
    smokingStatus: "",
    medicalHistory: "",
    beneficiaryRelation: "",
  })

  // Fresh form every visit - no persistence



  const handleChange = (e) => {
    const { name, value } = e.target

    // when the user switches policy type, clear fields that don't apply
    if (name === "policyType") {
      setFormData((prev) => ({
        ...prev,
        policyType: value,
        vehicleType: "",
        vehicleAge: "",
        drivingHistory: "",
        smokingStatus: "",
        medicalHistory: "",
        beneficiaryRelation: "",
      }))
      return
    }

    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const fetchRecommendations = async () => {
    setLoading(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Generate mock recommendations based on form data
      const mockRecommendations = generateMockRecommendations(formData)
      setRecommendations(mockRecommendations)
      setShowForm(false)
    } catch (error) {
      console.error('Error fetching recommendations:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateMockRecommendations = (data) => {
    const { policyType, age, budget } = data
    const basePremium = Math.floor(budget * 0.8)
    
    return Array.from({ length: 5 }, (_, index) => ({
      id: index + 1,
      policyName: `${policyType.charAt(0).toUpperCase() + policyType.slice(1)} Plus ${index + 1}`,
      company: ['HDFC ERGO', 'ICICI Lombard', 'Bajaj Allianz', 'Star Health', 'Max Bupa'][index],
      coverage: Math.floor(budget * (5 + index * 2)),
      premium: Math.floor(basePremium + (index * basePremium * 0.15)),
      score: 95 - (index * 5),
      csr: 95.2 - (index * 0.8),
      type: policyType,
      features: [
        'Cashless Claims',
        'No Pre-Policy Medical Check-up',
        '24/7 Customer Support',
        'Easy Claim Process'
      ],
      benefits: [
        'Wide Hospital Network',
        'Quick Claim Settlement',
        'Comprehensive Coverage',
        'Add-on Benefits Available'
      ],
      reasoning: `Perfect match for ${age} year old ${data.gender} with ${policyType} insurance needs. Offers excellent coverage within your ₹${parseInt(budget).toLocaleString('en-IN')} budget.`,
      eligibility: {
        minAge: 18,
        maxAge: 65,
        sumInsured: `₹${Math.floor(budget * (5 + index * 2)).toLocaleString('en-IN')}`
      }
    }))
  }

  const restartForm = () => {
    setShowForm(true)
    setRecommendations([])
    setCurrentStep(0)
    setFormData({
      age: "",
      gender: "",
      familySize: "",
      jobType: "",
      healthCondition: "",
      budget: "",
      riskAppetite: "",
      policyType: "",
      vehicleType: "",
      vehicleAge: "",
      drivingHistory: "",
      smokingStatus: "",
      medicalHistory: "",
      beneficiaryRelation: "",
    })
  }

  const validateStep1 = () => {
    return formData.policyType && formData.age && formData.gender
  }

  const validateStep2 = () => {
    const baseValid = formData.jobType
    if (formData.policyType === 'health' || formData.policyType === 'life') {
      const healthValid = formData.healthCondition
      const lifeValid = formData.policyType === 'life' ? formData.smokingStatus : true
      const familyValid = formData.familySize
      return baseValid && healthValid && lifeValid && familyValid
    }
    if (formData.policyType === 'vehicle') {
      return baseValid && formData.vehicleType && formData.vehicleAge && formData.drivingHistory
    }
    return baseValid
  }

  const validateStep3 = () => {
    return formData.budget && formData.riskAppetite
  }

  const nextStep = () => {
    setCurrentStep((prev) => Math.min(prev + 1, 2))
  }

  const previousStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0))
  }

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <PolicyBasicsStep
            formData={formData}
            handleChange={handleChange}
            validate={validateStep1}
            nextStep={nextStep}
          />
        )
      case 1:
        return (
          <PersonalDetailsStep
            formData={formData}
            handleChange={handleChange}
            validate={validateStep2}
            nextStep={nextStep}
            previousStep={previousStep}
          />
        )
      case 2:
        return (
          <FinancialStep
            formData={formData}
            handleChange={handleChange}
            handleSubmit={fetchRecommendations}
            loading={loading}
            validate={validateStep3}
            previousStep={previousStep}
          />
        )
      default:
        return null
    }
  }

  const handleExportPDF = () => {
    // Create a simple HTML content for PDF export simulation
    const content = `
      <h2>Insurance Recommendations Report</h2>
      <h3>Search Criteria</h3>
      <p><strong>Age:</strong> ${formData.age} years</p>
      <p><strong>Policy Type:</strong> ${formData.policyType.charAt(0).toUpperCase() + formData.policyType.slice(1)} Insurance</p>
      <p><strong>Budget:</strong> ₹${Number.parseInt(formData.budget).toLocaleString("en-IN")}</p>
      
      <h3>Recommended Policies</h3>
      ${recommendations.map((policy, index) => `
        <div style="border: 1px solid #ccc; margin: 10px 0; padding: 10px;">
          <h4>#${index + 1} - ${policy.policyName}</h4>
          <p><strong>Company:</strong> ${policy.company}</p>
          <p><strong>Coverage:</strong> ₹${policy.coverage.toLocaleString("en-IN")}</p>
          <p><strong>Premium:</strong> ₹${policy.premium.toLocaleString("en-IN")}</p>
          <p><strong>Score:</strong> ${policy.score}/100</p>
          <p><strong>Features:</strong> ${policy.features.join(", ")}</p>
        </div>
      `).join("")}
    `
    
    const newWindow = window.open("", "_blank")
    newWindow.document.write(`
      <html>
        <head>
          <title>Insurance Recommendations - PolicyMate</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h2 { color: #6366f1; }
            h3 { color: #333; margin-top: 30px; }
            h4 { color: #666; }
          </style>
        </head>
        <body>
          ${content}
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 500);
            }
          </script>
        </body>
      </html>
    `)
    newWindow.document.close()
  }

  return (
    <div className="home-integrated">
      <div className="container">
        {/* Hero Section */}
        <div className="hero-section">
          <div className="hero-content">
            <h1 className="hero-title">
              Find Your Perfect Insurance Policy
            </h1>
            <p className="hero-description">
              Answer a few questions and get personalized insurance recommendations tailored to your needs
            </p>
          </div>
        </div>

        {/* Form Wizard Section */}
        {showForm && (
          <div className="form-wizard-container">
            <div className="stepper-wrapper">
              <Stepper
                activeStep={currentStep}
                styleConfig={{
                  activeBgColor: '#6366f1',
                  activeTextColor: '#fff',
                  completedBgColor: '#8b5cf6',
                  completedTextColor: '#fff',
                  inactiveBgColor: 'rgba(180,180,180,0.3)',
                  inactiveTextColor: '#9ca3af',
                  size: '2.5em',
                  circleFontSize: '1rem',
                  labelFontSize: '0.875rem',
                  borderRadius: '50%',
                  fontWeight: 500,
                }}
                connectorStyleConfig={{
                  activeColor: '#6366f1',
                  completedColor: '#8b5cf6',
                  disabledColor: 'rgba(180,180,180,0.3)',
                  size: 2,
                  stepSize: '2.5em',
                  style: 'solid',
                }}
                className="custom-stepper"
              >
                <Step label="Policy & Basics" />
                <Step label="Details" />
                <Step label="Financial" />
              </Stepper>
            </div>
            
            <div className="step-form-content">
              {renderStep()}
            </div>
          </div>
        )}        {/* Loading State */}
        {loading && (
          <div className="loading-section">
            <div className="loading-container">
              <div className="spinner"></div>
              <h3>Analyzing Your Profile</h3>
              <p>Finding the best insurance policies that match your needs...</p>
            </div>
          </div>
        )}

        {/* Recommendations Section */}
        {!showForm && !loading && (
          <div className="recommendations-section">
            <div className="recommendations-header">
              <div className="header-content">
                <h2 className="section-title">Your Personalized Recommendations</h2>
                <p className="section-description">
                  Based on your search, we found {recommendations.length} policies that match your needs
                </p>
              </div>
              <div className="header-actions">
                <button className="btn btn-secondary" onClick={restartForm}>
                  New Search
                </button>
                <button className="btn btn-secondary" onClick={handleExportPDF}>
                  <Download size={20} />
                  Export PDF
                </button>
              </div>
            </div>

            <div className="recommendations-list">
              {recommendations.map((policy, index) => (
                <div key={policy.id} className="recommendation-item">
                  <div className="recommendation-rank">
                    <div className="rank-badge">#{index + 1}</div>
                    <div className="rank-label">Best Match</div>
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
        )}
      </div>
    </div>
  )
}

export default Home
