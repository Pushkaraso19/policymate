import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Search,
  Shield,
} from 'lucide-react';
import { policiesAPI } from '@/services/api';
import apiClient from '@/services/api';
import MarketingFooter from '@/components/Footer';
import MarketingHeader from '@/components/Navbar';
import '@/styles/landing-page.css';

const PublicPoliciesPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialCategory = (searchParams.get('category') || 'all').toLowerCase();
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [policies, setPolicies] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiClient.get('/categories').then((res) => {
      if (!cancelled && Array.isArray(res.data)) {
        setCategories(res.data);
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    setSelectedCategory((searchParams.get('category') || 'all').toLowerCase());
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    const fetchPolicies = async () => {
      setLoading(true);
      try {
        const params = {};
        if (selectedCategory && selectedCategory !== 'all') {
          params.category = selectedCategory;
        }
        const response = await policiesAPI.getPolicies(params);
        if (!cancelled) {
          setPolicies(Array.isArray(response.data) ? response.data : []);
        }
      } catch (error) {
        if (!cancelled) {
          setPolicies([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchPolicies();
    return () => { cancelled = true; };
  }, [selectedCategory]);

  const toSentenceCase = (str) => {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  const displayedPolicies = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return policies;
    return policies.filter((p) =>
      p.name.toLowerCase().includes(q) ||
      p.provider.toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    );
  }, [policies, query]);

  return (
    <div className="pm-root">
      <MarketingHeader />

      <section className="pm-catpage-hero">
        <div className="pm-catpage-hero-grid" />
        <div className="pm-catpage-hero-inner pm-anim pm-d1">
          <nav className="pm-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/" className="pm-crumb-link">Home</Link>
            <span className="pm-crumb-sep">/</span>
            <Link to="/categories" className="pm-crumb-link">Categories</Link>
            <span className="pm-crumb-sep">/</span>
            <span className="pm-crumb-current">Explore Policies</span>
          </nav>

          <div className="pm-catpage-main">
            <div className="pm-catpage-copy">
              <h1 className="pm-catpage-h1">
                Browse policy options<br /><em>before you log in</em>
              </h1>
              <p className="pm-catpage-sub">
                Discover plans by category, compare premiums, and shortlist policies quickly.
              </p>
            </div>

            <div className="pm-catpage-stats" aria-label="Policies summary">
              <div className="pm-catpage-stat">
                <span className="pm-catpage-stat-val">{displayedPolicies.length}</span>
                <span className="pm-catpage-stat-label">Visible Policies</span>
              </div>
              <div className="pm-catpage-stat">
                <span className="pm-catpage-stat-val">{selectedCategory === 'all' ? 'All' : toSentenceCase(selectedCategory)}</span>
                <span className="pm-catpage-stat-label">Category</span>
              </div>
              <div className="pm-catpage-stat">
                <span className="pm-catpage-stat-val">
                  Live
                </span>
                <span className="pm-catpage-stat-label">Database Data</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="pm-catpage-controls">
        <div className="pm-catpage-controls-inner">
          <div className="pm-catpage-search-wrap">
            <Search size={14} className="pm-catpage-search-icon" />
            <input
              className="pm-catpage-search"
              type="text"
              placeholder="Search policies..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="pm-polpage-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id ?? c.slug} value={(c.slug || '').toLowerCase()}>
                {c.name}
              </option>
            ))}
          </select>

          <span className="pm-catpage-count">
            {displayedPolicies.length} of {policies.length} policies
          </span>
        </div>
      </div>

      <div className="pm-catpage-body">
        <div className="pm-catpage-body-inner">
          {loading ? (
            <div className="pm-catpage-empty">
              <div className="pm-catpage-empty-title">Loading policies...</div>
            </div>
          ) : displayedPolicies.length === 0 ? (
            <div className="pm-catpage-empty">
              <div className="pm-catpage-empty-title">No policies found</div>
              <p>Try a different search term or category.</p>
            </div>
          ) : (
            <div className="pm-catpage-grid">
              {displayedPolicies.map((policy, i) => (
                <div
                  className="pm-catpage-card pm-anim"
                  style={{ animationDelay: `${0.04 + i * 0.04}s` }}
                  key={policy.id ?? i}
                  data-testid={`public-policy-${policy.id}`}
                >
                  <div className="pm-catpage-card-icon">
                    <Shield size={22} color="var(--primary)" />
                  </div>
                  <div className="pm-catpage-card-name">{policy.name}</div>
                  <div className="pm-catpage-card-desc">{policy.provider}</div>
                  <div className="pm-catpage-card-desc" style={{ marginBottom: '0.8rem' }}>
                    Coverage: Rs {Number(policy.coverage_amount || 0).toLocaleString('en-IN')}
                  </div>
                  <div className="pm-catpage-card-footer">
                    <span className="pm-catpage-card-tag">
                      {(policy.category || 'policy').replace('_', ' ')}
                    </span>
                    <span className="pm-catpage-card-tag" style={{ color: 'var(--primary)' }}>
                      Rs {Number(policy.premium_annual || 0).toLocaleString('en-IN')}/yr
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <section className="pm-cta-section">
        <div className="pm-cta-inner">
          <h2 className="pm-cta-h2">Ready to shortlist the best one?</h2>
          <p className="pm-cta-sub">Create your account to save, compare, and get AI-backed recommendations.</p>
          <button className="pm-btn-white" onClick={() => navigate('/register')} data-testid="public-pol-cta-btn">
            Get Started Free <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
};

export default PublicPoliciesPage;
