import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

import BrandLogo from '@/components/BrandLogo';
import { useAuth } from '@/contexts/AuthContext';
import '@/styles/navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, logout } = useAuth();

  const isActiveRoute = (path) => location.pathname === path;

  const navLinkClass = (active) => `pm-nav-link${active ? ' pm-nav-link-active' : ''}`;

  const handleSectionClick = (sectionId) => (e) => {
    e.preventDefault();

    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      return;
    }

    const section = document.getElementById(sectionId);
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `/#${sectionId}`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="pm-nav">
      <div className="pm-nav-inner">
        <a className="pm-logo" href="/">
          <BrandLogo className="h-8 w-8" />
          <span className="pm-logo-name">Policy Mate</span>
        </a>

        <div className="pm-nav-links">
          {!isAuthenticated ? (
            <>
              <button className={navLinkClass(location.pathname === '/' && !location.hash)} onClick={() => navigate('/')}>Home</button>
              <a href="/#categories" className={navLinkClass(location.hash === '#categories')} onClick={handleSectionClick('categories')}>Categories</a>
              <a href="/#features" className={navLinkClass(location.hash === '#features')} onClick={handleSectionClick('features')}>Features</a>
              <a href="/#how-it-works" className={navLinkClass(location.hash === '#how-it-works')} onClick={handleSectionClick('how-it-works')}>How It Works</a>
              <button className="pm-btn-ghost" onClick={() => navigate('/login')} data-testid="nav-login-btn">
                Login
              </button>
              <button className="pm-btn-accent" onClick={() => navigate('/register')} data-testid="nav-register-btn">
                Get Started <ArrowRight size={14} />
              </button>
            </>
          ) : (
            <>
              <button className={navLinkClass(isActiveRoute('/dashboard'))} onClick={() => navigate('/dashboard')}>Dashboard</button>
              <button className={navLinkClass(isActiveRoute('/policies'))} onClick={() => navigate('/policies')}>Policies</button>
              <button className={navLinkClass(isActiveRoute('/compare'))} onClick={() => navigate('/compare')}>Compare</button>
              <button className={navLinkClass(isActiveRoute('/ai-recommendations'))} onClick={() => navigate('/ai-recommendations')}>AI Recommendations</button>
              <button className={navLinkClass(isActiveRoute('/saved'))} onClick={() => navigate('/saved')}>Saved</button>
              <button className={navLinkClass(isActiveRoute('/profile'))} onClick={() => navigate('/profile')}>Profile</button>
              <button className="pm-btn-ghost" onClick={handleLogout} data-testid="nav-logout-btn">
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;