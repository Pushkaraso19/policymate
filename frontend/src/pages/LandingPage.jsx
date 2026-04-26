import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Shield,
  TrendingUp,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  HeartPulse,
  Car,
  Home,
  Briefcase,
  Sparkles,
  ShieldCheck,
  Clock3,
  IndianRupee,
  Plane,
  Wheat,
  Lock,
  PawPrint,
  Smartphone,
  AlertTriangle,
} from 'lucide-react';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import apiClient from '@/services/api';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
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

const features = [
  { icon: Sparkles,    title: 'AI-Powered Matching',     desc: 'Matches your profile, budget, and coverage needs against live policy data in real time.' },
  { icon: ShieldCheck, title: 'Real-Time Comparison',    desc: 'Compare premiums, benefits, and claim settlement ratios side-by-side.' },
  { icon: Clock3,      title: 'Instant Expert Guidance', desc: 'Get recommendation reasoning immediately — no callbacks, no waiting.' },
  { icon: IndianRupee, title: 'Trusted Indian Insurers', desc: 'Access products from IRDAI-regulated insurers in a single seamless flow.' },
];

const LandingPage = () => {
  useSmoothScroll();
  const navigate = useNavigate();
  const location = useLocation();
  const [categories, setCategories] = useState(fallbackCategories);

  useEffect(() => {
    let cancelled = false;
    apiClient.get('/categories').then(res => {
      if (!cancelled && Array.isArray(res.data) && res.data.length) setCategories(res.data);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.slice(1);

    const timeoutId = window.setTimeout(() => {
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);

    return () => window.clearTimeout(timeoutId);
  }, [location.hash]);

  const displayCats = useMemo(() => (categories.length ? categories : fallbackCategories), [categories]);

  return (
    <div className="pm-root">
      <Navbar />

      {/* Hero */}
      <section className="pm-hero">
        <div className="pm-hero-grid-bg" />
        <div className="pm-hero-inner">
          <div>
            <div className="pm-badge pm-anim pm-d1">
              <Sparkles size={10} /> AI Insurance Advisor for India
            </div>
            <h1 className="pm-h1 pm-anim pm-d2" data-testid="hero-heading">
              Insurance decisions,<br /><em>finally made simple</em>
            </h1>
            <p className="pm-hero-desc pm-anim pm-d3" data-testid="hero-description">
              Compare real policies, evaluate premiums and benefits side by side, and get recommendation reasoning tailored to your profile.
            </p>
            <div className="pm-left-highlights pm-anim pm-d3" aria-label="Hero highlights">
              {[
                'No spam calls, only instant insights',
                'Transparent premium and feature comparison',
                'Built for Indian categories and policy terms',
              ].map((item) => (
                <div className="pm-left-highlight" key={item}>
                  <span className="pm-left-dot" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
            <div className="pm-cta-row pm-anim pm-d4">
              <button className="pm-btn-primary" onClick={() => navigate('/register')} data-testid="hero-cta-btn">
                Get Recommendations <ArrowRight size={16} />
              </button>
              <button className="pm-btn-outline" onClick={() => navigate('/policies-explore')} data-testid="hero-browse-btn">
                Browse Policies
              </button>
            </div>
          </div>

          <div className="pm-right-stack">
            <div className="pm-hero-card pm-anim pm-d3">
              <h3 className="pm-card-title">What you get</h3>
              {[
                'Policy recommendations by category and budget',
                'Side-by-side premium and coverage comparison',
                'Save policies and revisit decisions later',
                'Profile-based personalization for better fit',
              ].map(pt => (
                <div className="pm-check-row" key={pt}>
                  <div className="pm-check-dot"><ShieldCheck size={10} color="var(--primary)" /></div>
                  <p className="pm-check-text">{pt}</p>
                </div>
              ))}
              <div className="pm-best-for">
                <p className="pm-best-label">Best for</p>
                <p className="pm-best-text">Users who want high-confidence shortlisting before talking to insurers.</p>
              </div>
            </div>

            <div className="pm-stats pm-anim pm-d5">
              {[['65+', 'Policies Indexed'], ['12', 'Categories'], ['3', 'Comparison Slots'], ['AI', 'Assistant']].map(([v, l]) => (
                <div className="pm-stat-box" key={l}>
                  <div className="pm-stat-val">{v}</div>
                  <div className="pm-stat-label">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="pm-section pm-cats-section">
        <div className="pm-section-inner">
          <div className="pm-cats-header">
            <div>
              <div className="pm-section-tag"><Sparkles size={10} /> Coverage</div>
              <h2 className="pm-section-h2" data-testid="categories-heading">Insurance Categories</h2>
              <p className="pm-section-sub">Live categories and descriptions from your database</p>
            </div>
            <button className="pm-btn-outline" style={{ fontSize: '0.875rem', padding: '0.6rem 1.4rem' }} onClick={() => navigate('/categories')}>
              View All <ChevronRight size={14} />
            </button>
          </div>
          <div className="pm-cats-shell">
            <div className="pm-cats-fade pm-cats-fade-left" />
            <div className="pm-cats-fade pm-cats-fade-right" />

            <div className="pm-cats-track" data-testid="categories-conveyor">
              {[...displayCats, ...displayCats].map((cat, i) => {
                const slug = (cat.slug || '').toLowerCase();
                const Icon = iconBySlug[slug] || TrendingUp;
                const color = iconColorBySlug[slug] || 'var(--primary)';
                return (
                  <div className="pm-cat-card" key={`${cat.id ?? cat.name}-${i}`} onClick={() => navigate(`/policies-explore?category=${encodeURIComponent(slug)}`)} data-testid={`category-card-${i}`}>
                    <div className="pm-cat-icon"><Icon size={19} color={color} /></div>
                    <div className="pm-cat-name">{cat.name}</div>
                    <div className="pm-cat-desc">{cat.description}</div>
                    <span className="pm-cat-tag">{(cat.slug || 'cat').replace('_', ' ')}</span>
                    <ArrowUpRight size={15} className="pm-cat-arrow" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="pm-section">
        <div className="pm-section-inner">
          <div className="pm-section-tag"><Shield size={10} /> Why Policy Mate</div>
          <h2 className="pm-section-h2" data-testid="features-heading">A practical stack for fast,<br />informed decisions</h2>
          <div className="pm-features-grid">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <div className="pm-feat-card" key={i} data-testid={`feature-${i}`}>
                  <span className="pm-feat-num">0{i + 1}</span>
                  <div className="pm-feat-icon-wrap"><Icon size={22} color="var(--primary)" /></div>
                  <div className="pm-feat-title">{f.title}</div>
                  <div className="pm-feat-desc">{f.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="pm-section pm-hiw-section">
        <div className="pm-section-inner">
          <div className="pm-section-tag"><Clock3 size={10} /> Process</div>
          <h2 className="pm-section-h2">Three steps from<br />requirement to shortlist</h2>
          <div className="pm-steps">
            {[
              { n: '01', t: 'Share Your Requirements', d: 'Tell us about yourself, your family, and your insurance needs.' },
              { n: '02', t: 'Get AI Recommendations',  d: 'Our AI analyzes and suggests the best policies matched to your profile.' },
              { n: '03', t: 'Compare & Choose',        d: 'Review detailed comparisons and select the perfect policy.' },
            ].map((s, i) => (
              <div className="pm-step" key={i}>
                <span className="pm-step-num">{s.n}</span>
                <div className="pm-step-title">{s.t}</div>
                <div className="pm-step-desc">{s.d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pm-cta-section">
        <div className="pm-cta-inner">
          <h2 className="pm-cta-h2" data-testid="cta-heading">Ready to Find Your Perfect Policy?</h2>
          <p className="pm-cta-sub">Join thousands of Indians who trust Policy Mate for their insurance needs</p>
          <button className="pm-btn-white" onClick={() => navigate('/register')} data-testid="cta-button">
            Get Started Free <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;