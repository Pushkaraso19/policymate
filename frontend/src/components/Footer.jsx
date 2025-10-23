import { Shield, Github, Twitter, Linkedin } from "lucide-react"
import "../styles/Footer.css"

function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-brand">
            <div className="footer-logo">
              <Shield className="footer-logo-icon" />
              <span className="footer-logo-text">PolicyMate</span>
            </div>
            <p className="footer-description">
              AI-powered insurance advisor helping you find the perfect policy for your needs.
            </p>
          </div>
          <div>
            <div className="footer-column">
              <h4 className="footer-title">Connect</h4>
              <div className="footer-social">
                <a href="https://github.com/Pushkaraso19/policymate" className="social-link" aria-label="GitHub">
                  <Github size={20} />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-copyright">© {currentYear} PolicyMate. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
