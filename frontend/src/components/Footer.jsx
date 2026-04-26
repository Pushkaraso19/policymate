import React from 'react';
import { Shield, ArrowUpRight } from 'lucide-react';
import '@/styles/footer.css';

const Footer = () => {
  return (
    <footer className="pm-footer">
      <div className="pm-footer-inner">
        <div className="pm-footer-grid">

          {/* Brand */}
          <div>
            <a className="pm-logo" href="/">
              <span className="pm-logo-name">Policy Mate</span>
            </a>
            <p className="pm-footer-brand-desc">
              AI-powered insurance discovery and comparison. Compare categories, inspect premiums,
              evaluate coverage depth, and make decisions with transparent reasoning.
            </p>
            <div className="pm-footer-pill">
              <Shield size={10} /> Real policy data. Better shortlisting.
            </div>
          </div>

          {/* Explore */}
          <div>
            <div className="pm-footer-col-label">Explore</div>
            <ul className="pm-footer-links">
              {[
                ['#categories',  'Insurance Categories'],
                ['#features',    'Platform Features'],
                ['#how-it-works','How It Works'],
                ['#compare',     'Compare Policies'],
              ].map(([h, l]) => (
                <li key={l}><a href={h} className="pm-footer-link">{l}</a></li>
              ))}
            </ul>
          </div>

          {/* Start */}
          <div>
            <div className="pm-footer-col-label">Start</div>
            <ul className="pm-footer-links">
              {[
                ['Create Account',       '/register'],
                ['Login',                '/login'],
                ['Browse Policies',      '/policies-explore'],
                ['Get Recommendations',  '/register'],
              ].map(([l, h]) => (
                <li key={l}>
                  <a href={h} className="pm-footer-link">
                    {l} <ArrowUpRight size={11} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pm-footer-bottom">
          <span className="pm-footer-copy">
            © {new Date().getFullYear()} Policy Mate. Powered by AI. Made for India.
          </span>
          <div className="pm-footer-tagline">
            <span>Real policy comparison</span>
            <span>·</span>
            <span>Cleaner decisions</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;