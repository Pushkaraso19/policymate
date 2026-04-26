import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  TrendingUp,
  ArrowRight,
  ArrowUpRight,
  HeartPulse,
  Car,
  Home,
  Briefcase,
  Sparkles,
  ShieldCheck,
  Plane,
  Wheat,
  Lock,
  PawPrint,
  Smartphone,
  AlertTriangle,
  Search,
} from 'lucide-react';
import apiClient from '@/services/api';
import MarketingFooter from '@/components/Footer';
import MarketingHeader from '@/components/Navbar';
import '@/styles/landing-page.css';

const fallbackCategories = [
  { id: 1,  slug: 'life',        name: 'Life Insurance',        description: 'Provides financial protection to family after death of insured person' },
  { id: 2,  slug: 'health',      name: 'Health Insurance',      description: 'Covers medical expenses such as hospitalization and treatments' },
  { id: 3,  slug: 'vehicle',     name: 'Motor Insurance',       description: 'Insurance for vehicles like cars and bikes against damage or accidents' },
  { id: 4,  slug: 'travel',      name: 'Travel Insurance',      description: 'Protects travelers against medical emergencies, cancellations, or lost baggage' },
  { id: 5,  slug: 'home',        name: 'Property Insurance',    description: 'Covers homes and buildings against fire or natural disasters' },
  { id: 6,  slug: 'liability',   name: 'Liability Insurance',   description: 'Protects against legal liabilities caused to other people or property' },
  { id: 7,  slug: 'business',    name: 'Business Insurance',    description: 'Designed to protect businesses and commercial operations' },
  { id: 8,  slug: 'accident',    name: 'Personal Accident',     description: 'Financial support in case of accidental injury or death' },
  { id: 9,  slug: 'agriculture', name: 'Agriculture Insurance', description: 'Protecting crops, livestock, and weather-related risks for farmers' },
  { id: 10, slug: 'cyber',       name: 'Cyber Insurance',       description: 'Protection against cyber attacks and data breaches' },
  { id: 11, slug: 'pet',         name: 'Pet Insurance',         description: 'Covers medical expenses for pets like dogs and cats' },
  { id: 12, slug: 'gadget',      name: 'Gadget Insurance',      description: 'Protects electronic devices such as phones and laptops' },
];

const iconBySlug = {
  health: HeartPulse, life: Shield, vehicle: Car, motor: Car,
  travel: Plane, home: Home, property: Home, liability: AlertTriangle,
  business: Briefcase, accident: ShieldCheck, agriculture: Wheat,
  cyber: Lock, pet: PawPrint, gadget: Smartphone,
};

const iconColorBySlug = {
  health: '#0d9488', life: '#3b82f6', vehicle: '#f97316', motor: '#f97316',
  travel: '#8b5cf6', home: '#ec4899', property: '#ec4899', liability: '#f59e0b',
  business: '#06b6d4', accident: '#10b981', agriculture: '#84cc16',
  cyber: '#6366f1', pet: '#f43f5e', gadget: '#64748b',
};

const CategoriesPage = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState(fallbackCategories);
  const [query, setQuery] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiClient.get('/categories').then(res => {
      if (!cancelled && Array.isArray(res.data) && res.data.length) setCategories(res.data);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(c =>
      c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || (c.slug || '').toLowerCase().includes(q)
    );
  }, [categories, query]);

  return (
    <div className="pm-root">
      <MarketingHeader />

      {/* Hero */}
      <section className="pm-catpage-hero">
        <div className="pm-catpage-hero-grid" />
        <div className="pm-catpage-hero-inner pm-anim pm-d1">
          <nav className="pm-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/" className="pm-crumb-link">Home</Link>
            <span className="pm-crumb-sep">/</span>
            <span className="pm-crumb-current">Categories</span>
          </nav>

          <div className="pm-catpage-main">
            <div className="pm-catpage-copy">
              <h1 className="pm-catpage-h1">
                Every type of<br /><em>coverage, in one place</em>
              </h1>
              <p className="pm-catpage-sub">
                Browse all {categories.length} insurance categories available on Policy Mate.
                Click any category to explore plans, compare premiums, and get AI-powered recommendations.
              </p>
            </div>

            <div className="pm-catpage-stats" aria-label="Categories summary">
              <div className="pm-catpage-stat">
                <span className="pm-catpage-stat-val">{categories.length}</span>
                <span className="pm-catpage-stat-label">Categories</span>
              </div>
              <div className="pm-catpage-stat">
                <span className="pm-catpage-stat-val">65+</span>
                <span className="pm-catpage-stat-label">Policies Indexed</span>
              </div>
              <div className="pm-catpage-stat">
                <span className="pm-catpage-stat-val">IRDAI</span>
                <span className="pm-catpage-stat-label">Regulated Insurers</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky search + count bar */}
      <div className="pm-catpage-controls">
        <div className="pm-catpage-controls-inner">
          <div className="pm-catpage-search-wrap">
            <Search size={14} className="pm-catpage-search-icon" />
            <input
              className="pm-catpage-search"
              type="text"
              placeholder="Search categories…"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <span className="pm-catpage-count">
            {filtered.length} of {categories.length} categories
          </span>
        </div>
      </div>

      {/* Grid */}
      <div className="pm-catpage-body">
        <div className="pm-catpage-body-inner">
          <div className="pm-catpage-grid">
            {filtered.length === 0 ? (
              <div className="pm-catpage-empty">
                <div className="pm-catpage-empty-title">No categories found</div>
                <p>Try a different search term.</p>
              </div>
            ) : (
              filtered.map((cat, i) => {
                const slug = (cat.slug || '').toLowerCase();
                const Icon = iconBySlug[slug] || TrendingUp;
                const color = iconColorBySlug[slug] || 'var(--primary)';
                return (
                  <div
                    className="pm-catpage-card pm-anim"
                    style={{ animationDelay: `${0.04 + i * 0.04}s` }}
                    key={cat.id ?? cat.slug ?? i}
                    onClick={() => navigate(`/policies-explore?category=${encodeURIComponent(slug)}`)}
                    data-testid={`cat-card-${slug}`}
                  >
                    <div className="pm-catpage-card-icon">
                      <Icon size={22} color={color} />
                    </div>
                    <div className="pm-catpage-card-name">{cat.name}</div>
                    <div className="pm-catpage-card-desc">{cat.description}</div>
                    <div className="pm-catpage-card-footer">
                      <span className="pm-catpage-card-tag">
                        {(cat.slug || 'cat').replace('_', ' ')}
                      </span>
                      <ArrowUpRight size={15} className="pm-catpage-card-arrow" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* CTA */}
      <section className="pm-cta-section">
        <div className="pm-cta-inner">
          <h2 className="pm-cta-h2">Not sure which category fits you?</h2>
          <p className="pm-cta-sub">Let our AI ask a few quick questions and point you to the right coverage.</p>
          <button className="pm-btn-white" onClick={() => navigate('/register')} data-testid="catpage-cta-btn">
            Get AI Recommendation <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
};

export default CategoriesPage;