import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { policyService } from '@/services/policyService';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import {
  Loader2, ArrowLeft, Bookmark, GitCompare, CheckCircle2,
  Star, ShieldCheck, BadgeIndianRupee, FileText, ExternalLink,
  Search, Calculator, Package, MapPin, MessageSquare, Layers,
} from 'lucide-react';
import { toast } from 'sonner';
import '@/styles/policy-detail-page.css';

const PolicyDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [policy, setPolicy] = useState(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [age, setAge] = useState('');
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [hospitals, setHospitals] = useState([]);

  const fmt = (v) => `₹${Number(v || 0).toLocaleString()}`;

  useEffect(() => { fetchPolicy(); if (user) checkIfSaved(); }, [id]);

  const fetchPolicy = async () => {
    setLoading(true); setError('');
    try {
      const { data } = await policyService.getPolicyById(id);
      setPolicy(data);
      if (data.plans?.length > 0) setSelectedPlan(data.plans[0]);
      if (data.network_hospitals_available) fetchHospitals();
    } catch { setError('Failed to fetch policy details.'); toast.error('Failed to fetch policy details'); }
    finally { setLoading(false); }
  };

  const fetchHospitals = async () => {
    try { const r = await policyService.getPolicyHospitals(id); setHospitals(r.data || []); } catch {}
  };

  const checkIfSaved = async () => {
    try { const r = await policyService.getSavedPolicies(); setSaved(r.data.some(p => String(p.id) === String(id))); } catch {}
  };

  const handleSave = async () => {
    if (!user) { toast.error('Please login to save policies'); return; }
    try {
      if (saved) { await policyService.unsavePolicy(id); setSaved(false); toast.success('Removed from saved'); }
      else { await policyService.savePolicy(id); setSaved(true); toast.success('Policy saved!'); }
    } catch { toast.error('Failed to save policy'); }
  };

  const toggleAddon = (name) =>
    setSelectedAddons(p => p.includes(name) ? p.filter(n => n !== name) : [...p, name]);

  // ── Computed ─────────────────────────────────────────────────────────────
  const premiumRules = policy?.premium_rules || [];
  const ageNum = parseInt(age, 10);
  const matchedRule = ageNum > 0
    ? premiumRules.find(r => ageNum >= (r.age_min ?? 0) && ageNum <= (r.age_max ?? 999)) || null
    : null;

  // addonTotal uses addon_price (backend field name) with fallback to price
  const basePremiumRaw = matchedRule ? matchedRule.premium_amount : (policy?.premium_annual || 0);
  const baseCoverage = policy?.coverage_amount || 1;
  const selectedCoverage = selectedPlan?.coverage || baseCoverage;
  
  // Adjust premium based on selected plan coverage ratio
  const basePremium = baseCoverage > 0 
    ? basePremiumRaw * (selectedCoverage / baseCoverage) 
    : basePremiumRaw;

  const addonTotal = (policy?.addons || [])
    .filter(a => selectedAddons.includes(a.name))
    .reduce((s, a) => s + (Number(a.addon_price ?? a.price) || 0), 0);
  const totalPremium = basePremium + addonTotal;
  const totalMonthly = Math.round(totalPremium / 12);

  const displayRating = Number(policy?.rating || 0).toFixed(1);
  const displayCSR = Number(policy?.claim_settlement_ratio || 0).toFixed(1);
  const richFeatures = Array.isArray(policy?.features) ? policy.features : [];
  const simpleFeatures = Array.isArray(policy?.key_features) ? policy.key_features : [];
  const plans = Array.isArray(policy?.plans) ? policy.plans : [];
  const addons = Array.isArray(policy?.addons) ? policy.addons : [];
  const reviews = Array.isArray(policy?.reviews) ? policy.reviews : [];
  const documents = Array.isArray(policy?.documents) ? policy.documents : [];
  const eligibilityEntries = policy?.eligibility && typeof policy.eligibility === 'object'
    ? Object.entries(policy.eligibility) : [];
  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1) : null;
  const filteredHospitals = hospitals.filter(h =>
    !hospitalSearch ||
    (h.city || '').toLowerCase().includes(hospitalSearch.toLowerCase()) ||
    (h.hospital_name || '').toLowerCase().includes(hospitalSearch.toLowerCase())
  );
  const coverageDisplay = selectedPlan?.coverage
    ? fmt(selectedPlan.coverage) : fmt(policy?.coverage_amount);
  // KPI strip always shows total (base + addons) so it updates live
  const premiumDisplay = fmt(totalPremium);
  const monthlyDisplay = fmt(totalMonthly);

  // ── States ────────────────────────────────────────────────────────────────
  if (loading) return (
    <DashboardLayout>
      <div className="flex justify-center items-center py-24">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    </DashboardLayout>
  );

  if (!policy) return (
    <DashboardLayout>
      <div className="card-flat text-center py-16">
        <p className="text-muted-foreground text-lg">{error || 'Policy not found'}</p>
        <Button className="mt-5 btn-pill" variant="outline" onClick={fetchPolicy}>Retry</Button>
      </div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout>
      <div className="pm-policy-detail-page" data-testid="policy-detail-page">

        {/* Back */}
        <Button variant="ghost" onClick={() => navigate('/policies')}
          className="pm-policy-detail-back-btn mb-5" data-testid="back-btn">
          <ArrowLeft className="h-4 w-4" /> Back to Policies
        </Button>

        {/* ── HERO BANNER (light gradient) ──────────────────────────────── */}
        <div className="pm-hero-banner" style={{
          background: 'linear-gradient(135deg, #f0fdf9 0%, #e6f7f5 35%, #fff7f0 70%, #ffffff 100%)',
          border: '1px solid rgba(13,148,136,0.15)',
          boxShadow: '0 8px 32px rgba(13,148,136,0.08), 0 2px 8px rgba(13,148,136,0.05)',
        }}>
          <div className="pm-hero-inner">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="pm-hero-chips">
                <span className="pm-hero-chip" style={{ background: 'rgba(13,148,136,0.1)', borderColor: 'rgba(13,148,136,0.25)', color: '#0f766e' }}>
                  {policy.category} Insurance
                </span>
                <span className="pm-hero-chip" style={{ background: 'rgba(245,158,11,0.1)', borderColor: 'rgba(245,158,11,0.3)', color: '#92400e' }}>
                  <Star style={{ width: 11, height: 11 }} /> {displayRating} Rating
                </span>
                <span className="pm-hero-chip" style={{ background: 'rgba(52,211,153,0.1)', borderColor: 'rgba(52,211,153,0.3)', color: '#065f46' }}>
                  <ShieldCheck style={{ width: 11, height: 11 }} /> {displayCSR}% CSR
                </span>
              </div>
              <h1 className="pm-hero-title" data-testid="policy-name"
                style={{ color: '#0f172a' }}>{policy.name}</h1>
              <p className="pm-hero-provider" style={{ color: '#475569' }}>{policy.provider}</p>
            </div>

            <div className="pm-hero-actions" style={{ flexDirection: 'column', alignItems: 'flex-end', gap: '0.75rem' }}>
              {/* Action buttons */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button
                  className={`pm-hero-btn${saved ? ' pm-hero-btn-saved' : ''}`}
                  onClick={handleSave}
                  data-testid="save-policy-btn"
                  style={{ background: 'rgba(13,148,136,0.1)', borderColor: 'rgba(13,148,136,0.3)', color: '#0f766e' }}
                >
                  <Bookmark style={{ width: 15, height: 15, fill: saved ? '#0f766e' : 'none' }} />
                  {saved ? 'Saved' : 'Save'}
                </button>
                <button
                  className="pm-hero-btn"
                  onClick={() => navigate('/compare', { state: { comparePolicyId: id } })}
                  data-testid="add-to-compare-btn"
                  style={{ background: 'rgba(13,148,136,0.1)', borderColor: 'rgba(13,148,136,0.3)', color: '#0f766e' }}
                >
                  <GitCompare style={{ width: 15, height: 15 }} /> Compare
                </button>
                {documents.map((doc, i) => {
                  const docType = (doc.type || 'Document').replace('Policy ', '');
                  return (
                    <a key={i} href={doc.url} target="_blank" rel="noopener noreferrer"
                      className="pm-hero-btn"
                      data-testid={`hero-doc-${i}`}
                      style={{ background: 'rgba(13,148,136,0.1)', borderColor: 'rgba(13,148,136,0.3)', color: '#0f766e', textDecoration: 'none' }}
                    >
                      <FileText style={{ width: 15, height: 15 }} />
                      {docType}
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ── KPI STRIP ──────────────────────────────────────────────────── */}
        <div className="pm-kpi-strip">
          <div className="pm-kpi-card pm-kpi-card-teal">
            <div className="pm-kpi-label">Coverage Amount</div>
            <div className="pm-kpi-value" data-testid="coverage-amount">{coverageDisplay}</div>
          </div>
          <div className="pm-kpi-card pm-kpi-card-orange">
            <div className="pm-kpi-label">Annual Premium</div>
            <div className="pm-kpi-value" data-testid="annual-premium">{premiumDisplay}</div>
          </div>
          <div className="pm-kpi-card pm-kpi-card-slate">
            <div className="pm-kpi-label">Monthly Premium</div>
            <div className="pm-kpi-value" data-testid="monthly-premium">{monthlyDisplay}</div>
          </div>
        </div>

        {/* ── TWO COLUMN LAYOUT ──────────────────────────────────────────── */}
        <div className="pm-layout-grid">

          {/* ── MAIN COLUMN ─────────────────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>

            {/* About */}
            <div className="pm-section-card">
              <h2 className="pm-section-heading">About This Policy</h2>
              <p className="pm-section-subtext">{policy.description}</p>
            </div>

            {/* Key Features */}
            <div className="pm-section-card">
              <h2 className="pm-section-heading">Key Features</h2>
              {richFeatures.length > 0 ? richFeatures.map((f, i) => (
                <div key={i} className="pm-feature-row" data-testid={`feature-${i}`}>
                  <div className="pm-feature-icon-wrap">
                    <CheckCircle2 style={{ width: 14, height: 14, color: '#0d9488' }} />
                  </div>
                  <span className="pm-feature-name">{f.name}</span>
                  {f.value && <span className="pm-feature-value">{f.value}</span>}
                </div>
              )) : simpleFeatures.length > 0 ? simpleFeatures.map((f, i) => (
                <div key={i} className="pm-feature-row" data-testid={`feature-${i}`}>
                  <div className="pm-feature-icon-wrap">
                    <CheckCircle2 style={{ width: 14, height: 14, color: '#0d9488' }} />
                  </div>
                  <span className="pm-feature-name">{f}</span>
                </div>
              )) : (
                <p style={{ fontSize: '.875rem', color: '#94a3b8' }}>No feature details available.</p>
              )}
            </div>

            {/* Plans */}
            {plans.length > 0 && (
              <div className="pm-section-card">
                <h2 className="pm-section-heading" style={{ borderLeft: '3px solid #0d9488', paddingLeft: '0.75rem', marginBottom: '1rem' }}>Available Plans</h2>
                <div className="pm-plans-grid">
                  {plans.map((plan, i) => {
                    const sel = selectedPlan?.name === plan.name;
                    return (
                      <div key={i}
                        className={`pm-plan-card${sel ? ' pm-plan-selected' : ''}`}
                        onClick={() => setSelectedPlan(plan)}
                        data-testid={`plan-card-${i}`}>
                        {sel && (
                          <div className="pm-plan-badge">
                            <CheckCircle2 style={{ width: 12, height: 12, color: '#fff' }} />
                          </div>
                        )}
                        <div className="pm-plan-label">{plan.name || `Plan ${i + 1}`}</div>
                        <div className="pm-plan-coverage-val">
                          {plan.coverage ? fmt(plan.coverage) : '—'}
                        </div>
                        <div className="pm-plan-details">
                          {plan.tenure != null && <span>Tenure: {plan.tenure} yrs</span>}
                          {plan.deductible != null && <span>Deductible: {fmt(plan.deductible)}</span>}
                          {plan.premium != null && (
                            <span>Premium: {fmt(
                               matchedRule && baseCoverage > 0
                                 ? matchedRule.premium_amount * ((plan.coverage || baseCoverage) / baseCoverage)
                                 : plan.premium
                            )}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Premium Calculator */}
            {premiumRules.length > 0 && (
              <div className="pm-section-card">
                <h2 className="pm-section-heading">Premium Calculator</h2>
                <div className="pm-calc-wrap">
                  <span className="pm-calc-label">Your age:</span>
                  <input type="number" min="1" max="100" value={age}
                    onChange={e => setAge(e.target.value)}
                    placeholder="e.g. 35" className="pm-age-input"
                    data-testid="age-input" />
                  {matchedRule && age && (
                    <span style={{ fontSize: '.8rem', color: '#0f766e', fontWeight: 600 }}>
                      Age {age} qualifies for a premium
                    </span>
                  )}
                </div>
                {age && matchedRule ? (
                  <div className="pm-premium-result">
                    <div>
                      <div className="pm-pr-label">Annual Premium (Age {age})</div>
                      {matchedRule.risk_factor && (
                        <div className="pm-pr-band">Risk band: {matchedRule.risk_factor}</div>
                      )}
                      {addonTotal > 0 && (
                        <div className="pm-pr-band" style={{ color: '#f97316', marginTop: '0.15rem' }}>
                          Includes {selectedAddons.length} add-on{selectedAddons.length !== 1 ? 's' : ''}: +{fmt(addonTotal)}
                        </div>
                      )}
                    </div>
                    <div className="pm-pr-value">{fmt(totalPremium)}</div>
                  </div>
                ) : (
                  <p className="pm-calc-hint">
                    {age && !matchedRule
                      ? `No premium bracket found for age ${age}.`
                      : 'Enter your age above to calculate your applicable premium.'}
                  </p>
                )}
              </div>
            )}

            {/* Add-ons */}
            {addons.length > 0 && (
              <div className="pm-section-card">
                <h2 className="pm-section-heading">Optional Add-ons</h2>
                {addons.map((addon, i) => {
                  const active = selectedAddons.includes(addon.name);
                  return (
                    <div key={i}
                      className={`pm-addon-row${active ? ' pm-addon-active' : ''}`}
                      onClick={() => toggleAddon(addon.name)}
                      data-testid={`addon-${i}`}>
                      <div className="pm-addon-check">
                        {active && <CheckCircle2 style={{ width: 12, height: 12, color: '#fff' }} />}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="pm-addon-name">{addon.name}</div>
                        {addon.description && <div className="pm-addon-desc">{addon.description}</div>}
                      </div>
                      {addon.price != null && (
                        <div className="pm-addon-price">+{fmt(addon.price)}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Network Hospitals */}
            {(policy.network_hospitals_available || hospitals.length > 0) && (
              <div className="pm-section-card">
                <h2 className="pm-section-heading">Network Hospitals</h2>
                {hospitals.length > 0 ? (
                  <>
                    <div className="pm-search-bar">
                      <Search style={{ width: 15, height: 15, color: '#94a3b8', flexShrink: 0 }} />
                      <input placeholder="Search by name or city…"
                        value={hospitalSearch}
                        onChange={e => setHospitalSearch(e.target.value)}
                        data-testid="hospital-search" />
                    </div>
                    {filteredHospitals.length > 0 ? (
                      <div className="pm-hospitals-grid">
                        {filteredHospitals.map((h, i) => (
                          <div key={i} className="pm-hosp-chip">
                            <div className="pm-hosp-name">{h.hospital_name}</div>
                            <div className="pm-hosp-city">
                              {[h.city, h.state].filter(Boolean).join(', ')}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize: '.875rem', color: '#94a3b8' }}>No hospitals match your search.</p>
                    )}
                  </>
                ) : (
                  <p style={{ fontSize: '.875rem', color: '#94a3b8' }}>Loading hospital data…</p>
                )}
              </div>
            )}

            {/* Reviews — moved to end of main column */}
            {reviews.length > 0 && (
              <div className="pm-section-card">
                <div className="pm-reviews-meta">
                  <h2 className="pm-section-heading" style={{ marginBottom: 0 }}>Customer Reviews</h2>
                  {avgRating && (
                    <span className="pm-avg-badge">
                      <Star style={{ width: 12, height: 12 }} />
                      {avgRating} avg · {reviews.length} review{reviews.length !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                {reviews.map((r, i) => (
                  <div key={i} className="pm-review-card" data-testid={`review-${i}`}>
                    <div className="pm-review-top">
                      <span className="pm-review-author">{r.user_name || 'Anonymous'}</span>
                      <div className="pm-stars">
                        {[1,2,3,4,5].map(s => (
                          <span key={s} className={`pm-star${(r.rating||0)>=s?' on':''}`}>★</span>
                        ))}
                      </div>
                    </div>
                    {r.review_text && <p className="pm-review-body">{r.review_text}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── SIDEBAR ─────────────────────────────────────────────────── */}
          <div className="pm-sidebar">

            {/* Policy Stats */}
            <div className="pm-sidebar-card">
              <div className="pm-sidebar-title">Policy Stats</div>
              <div className="pm-kv-row">
                <span className="pm-kv-label">Rating</span>
                <span className="pm-kv-value">{displayRating} / 5.0</span>
              </div>
              <div className="pm-kv-row">
                <span className="pm-kv-label">Claim Settlement</span>
                <span className="pm-kv-value pm-kv-value-green">{displayCSR}%</span>
              </div>
              <div className="pm-kv-row">
                <span className="pm-kv-label">Base Premium</span>
                <span className="pm-kv-value">
                  {fmt(matchedRule ? matchedRule.premium_amount : policy.premium_annual)}
                </span>
              </div>
              {selectedAddons.length > 0 && (
                <div className="pm-kv-row">
                  <span className="pm-kv-label">Add-ons</span>
                  <span className="pm-kv-value pm-kv-value-orange">+{fmt(addonTotal)}</span>
                </div>
              )}
              {(selectedAddons.length > 0 || (age && matchedRule)) && (
                <div className="pm-kv-total-row">
                  <span className="pm-kv-total-label">Total / year</span>
                  <span className="pm-kv-total-value">{fmt(totalPremium)}</span>
                </div>
              )}
            </div>

            {/* Selected Plan */}
            {selectedPlan && (
              <div className="pm-sidebar-card">
                <div className="pm-sidebar-title">Selected Plan</div>
                <div className="pm-kv-row">
                  <span className="pm-kv-label">Plan</span>
                  <span className="pm-kv-value">{selectedPlan.name || '—'}</span>
                </div>
                {selectedPlan.coverage != null && (
                  <div className="pm-kv-row">
                    <span className="pm-kv-label">Coverage</span>
                    <span className="pm-kv-value pm-kv-value-green">{fmt(selectedPlan.coverage)}</span>
                  </div>
                )}
                {selectedPlan.tenure != null && (
                  <div className="pm-kv-row">
                    <span className="pm-kv-label">Tenure</span>
                    <span className="pm-kv-value">{selectedPlan.tenure} yrs</span>
                  </div>
                )}
                {selectedPlan.deductible != null && (
                  <div className="pm-kv-row">
                    <span className="pm-kv-label">Deductible</span>
                    <span className="pm-kv-value">{fmt(selectedPlan.deductible)}</span>
                  </div>
                )}
              </div>
            )}

            {/* Eligibility */}
            {eligibilityEntries.length > 0 && (
              <div className="pm-sidebar-card">
                <div className="pm-sidebar-title">Eligibility</div>
                <div className="pm-kv-row" style={{ flexWrap: 'wrap', gap: '.3rem' }}>
                  {eligibilityEntries.map(([k, v]) => (
                    <span key={k} className="pm-elig-chip">
                      {k.replace(/_/g, ' ')}: {v}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Estimated Premium — moved here above Take Action */}
            {(totalPremium > 0) && (
              <div className="pm-sidebar-card" style={{
                background: 'linear-gradient(135deg,rgba(255,237,213,0.6),rgba(249,115,22,0.08))',
                border: '1px solid rgba(249,115,22,0.22)',
              }}>
                <div className="pm-sidebar-title" style={{ color: '#c2410c', borderColor: 'rgba(249,115,22,0.18)' }}>
                  Your Estimated Premium
                </div>
                <div className="pm-kv-row">
                  <span className="pm-kv-label">Base premium</span>
                  <span className="pm-kv-value">{fmt(basePremium)}</span>
                </div>
                {addonTotal > 0 && (
                  <div className="pm-kv-row">
                    <span className="pm-kv-label">Add-ons ({selectedAddons.length})</span>
                    <span className="pm-kv-value pm-kv-value-orange">+{fmt(addonTotal)}</span>
                  </div>
                )}
                <div className="pm-kv-total-row" style={{ borderColor: 'rgba(249,115,22,0.22)' }}>
                  <span style={{ color: '#c2410c', fontWeight: 700 }}>Total / year</span>
                  <span style={{ color: '#ea580c', fontWeight: 700, fontSize: '1.05rem' }}>{fmt(totalPremium)}</span>
                </div>
                <div style={{ fontSize: '.72rem', color: '#92400e', marginTop: '.45rem', textAlign: 'center' }}>
                  ≈ {fmt(totalMonthly)} / month
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="pm-sidebar-card" style={{ textAlign: 'center' }}>
              <div className="pm-sidebar-title">Take Action</div>
              <Button size="lg" className="btn-pill w-full"
                style={{
                  background: 'linear-gradient(115deg,#fb923c,#f97316 45%,#ea580c)',
                  color: '#fff', border: 'none',
                  boxShadow: '0 8px 20px rgba(234,88,12,.3)',
                  fontWeight: 700,
                }}
                data-testid="get-quote-btn-sidebar">
                Get a Quote
              </Button>
              <p style={{ fontSize: '.74rem', color: '#94a3b8', marginTop: '.65rem', lineHeight: 1.4 }}>
                No spam · Instant quotes · Compare with ease
              </p>
            </div>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default PolicyDetailPage;