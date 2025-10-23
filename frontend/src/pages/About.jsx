import { Brain, TrendingUp, ShieldCheck, Sparkles, Users, Award, Target, Zap, Shield } from "lucide-react"
import "../styles/About.css"

function About() {
  const features = [
    {
      icon: <Brain size={32} />,
      title: "AI-Powered Recommendations",
      description:
        "Advanced machine learning algorithms analyze your profile and recommend the best insurance policies tailored to your needs.",
    },
    {
      icon: <TrendingUp size={32} />,
      title: "Smart Ranking System",
      description:
        "Multi-criteria decision making considers coverage, premium, claim settlement ratio, and more for accurate rankings.",
    },
    {
      icon: <ShieldCheck size={32} />,
      title: "Trusted Real Data",
      description:
        "Access real policy data from 30+ top insurers including HDFC, ICICI, LIC, Star Health, and many more.",
    },
  ]

  const stats = [
    { icon: <Users size={24} />, value: "30+", label: "Insurance Partners" },
    { icon: <Award size={24} />, value: "100+", label: "Policies Available" },
    { icon: <Sparkles size={24} />, value: "95%", label: "Accuracy Rate" },
  ]

  const mission = [
    {
      icon: <Target size={32} />,
      title: "Our Mission",
      description:
        "To democratize insurance access by providing personalized, data-driven recommendations that help individuals and families find the perfect coverage for their needs.",
    },
    {
      icon: <Zap size={32} />,
      title: "Our Vision",
      description:
        "To become the most trusted insurance advisory platform, empowering millions to make informed financial decisions with confidence.",
    },
    {
      icon: <Shield size={32} />,
      title: "Our Values",
      description:
        "Transparency, accuracy, and user-centricity drive everything we do. We believe everyone deserves access to the best insurance options.",
    },
  ]

  return (
    <div className="about-page">
      {/* Hero Section */}
      <section className="about-hero">
        <div className="container">
          <div className="hero-content fade-in">
            <div className="hero-badge">
              <Sparkles size={16} />
              <span>About PolicyMate</span>
            </div>

            <h1 className="hero-title">
              Revolutionizing Insurance
              <span className="gradient-text"> Decision Making</span>
            </h1>

            <p className="hero-description">
              PolicyMate is an AI-powered insurance advisory platform that helps you navigate the complex world of 
              insurance with confidence. We combine cutting-edge technology with comprehensive market data to deliver 
              personalized recommendations that truly match your needs.
            </p>

            <div className="hero-stats">
              {stats.map((stat, index) => (
                <div key={index} className="stat-item">
                  <div className="stat-icon">{stat.icon}</div>
                  <div className="stat-value">{stat.value}</div>
                  <div className="stat-label">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="mission-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Why We Built PolicyMate</h2>
            <p className="section-description">
              Insurance should be accessible, transparent, and tailored to your unique needs
            </p>
          </div>

          <div className="mission-grid">
            {mission.map((item, index) => (
              <div key={index} className="mission-card card fade-in">
                <div className="mission-icon">{item.icon}</div>
                <h3 className="mission-title">{item.title}</h3>
                <p className="mission-description">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how-it-works-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">How PolicyMate Works</h2>
            <p className="section-description">
              Our intelligent system makes finding the right insurance simple and accurate
            </p>
          </div>

          <div className="steps-container">
            <div className="step-item">
              <div className="step-number">1</div>
              <div className="step-content">
                <h3>Create Your Profile</h3>
                <p>Tell us about yourself, your family, budget, and insurance preferences. Our secure platform keeps your data safe.</p>
              </div>
            </div>

            <div className="step-item">
              <div className="step-number">2</div>
              <div className="step-content">
                <h3>AI Analysis</h3>
                <p>Our advanced algorithms analyze thousands of policies from 30+ insurers to find matches based on your unique profile.</p>
              </div>
            </div>

            <div className="step-item">
              <div className="step-number">3</div>
              <div className="step-content">
                <h3>Get Recommendations</h3>
                <p>Receive personalized policy recommendations ranked by relevance, with clear explanations of why each option suits you.</p>
              </div>
            </div>

            <div className="step-item">
              <div className="step-number">4</div>
              <div className="step-content">
                <h3>Compare & Choose</h3>
                <p>Use our comparison tools to evaluate policies side-by-side and make an informed decision with confidence.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">What Makes Us Different</h2>
            <p className="section-description">
              Cutting-edge technology meets insurance expertise to deliver the best recommendations
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card card fade-in">
                <div className="feature-icon">{feature.icon}</div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data & Trust Section */}
      <section className="trust-section">
        <div className="container">
          <div className="trust-content">
            <div className="trust-text">
              <h2>Real Data, Real Results</h2>
              <p>
                We partner with leading insurance companies to provide you with the most up-to-date policy information, 
                claim settlement ratios, and pricing. Our database is continuously updated to ensure accuracy.
              </p>
              <ul className="trust-points">
                <li>✓ Real-time policy data from 30+ insurers</li>
                <li>✓ Verified claim settlement ratios</li>
                <li>✓ Transparent pricing with no hidden fees</li>
                <li>✓ Secure data handling and privacy protection</li>
              </ul>
            </div>
            <div className="trust-visual">
              <div className="trust-badge">
                <Shield size={48} />
                <span>Trusted by Thousands</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <div className="cta-content">
              <h2 className="cta-title">Ready to Find Your Perfect Policy?</h2>
              <p className="cta-description">
                Join thousands of users who trust PolicyMate for their insurance needs. Get started today and discover 
                policies tailored specifically for you.
              </p>
            </div>
              <a href="/" className="btn btn-primary btn-lg">
                Get Started Now
              </a>
          </div>
        </div>
      </section>
    </div>
  )
}

export default About