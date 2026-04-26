import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { dashboardService } from '@/services/dashboardService';
import { policyService } from '@/services/policyService';
import { recommendationService } from '@/services/recommendationService';
import DashboardLayout from '@/components/DashboardLayout';
import PolicyCard from '@/components/PolicyCard';
import { Button } from '@/components/ui/button';
import {
  Loader2, Sparkles, ArrowRight, Activity, ShieldCheck, Bookmark,
  GitCompare, ChevronRight, Clock, Star, TrendingUp, Lightbulb,
  Eye, Trash2, BarChart2, Search, AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import '@/styles/dashboard.css';

const fmt = (v) => v ? `₹${Number(v).toLocaleString('en-IN')}` : '—';
const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';

const EmptyState = ({ icon: Icon, title, desc, cta, onCta }) => (
  <div style={{ textAlign: 'center', padding: '2rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
    <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(13,148,136,0.08)', display: 'grid', placeItems: 'center' }}>
      <Icon style={{ width: 22, height: 22, color: '#0d9488' }} />
    </div>
    <p style={{ fontWeight: 700, fontSize: '.9rem', color: '#0f172a', margin: 0 }}>{title}</p>
    <p style={{ fontSize: '.78rem', color: '#94a3b8', margin: 0 }}>{desc}</p>
    {cta && <button onClick={onCta} style={{ marginTop: '0.4rem', fontSize: '.78rem', fontWeight: 700, color: '#0d9488', background: 'none', border: 'none', cursor: 'pointer' }}>{cta} →</button>}
  </div>
);

const SectionHead = ({ title, linkLabel, onLink }) => (
  <div className="pm-dash-section-head">
    <h2 className="pm-dash-section-title">{title}</h2>
    {linkLabel && <button className="pm-dash-panel-link" onClick={onLink}>{linkLabel} <ChevronRight style={{ width: 12, height: 12, display: 'inline' }} /></button>}
  </div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [savedPolicyIds, setSavedPolicyIds] = useState([]);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryRes, savedRes] = await Promise.allSettled([
        dashboardService.getSummary(),
        policyService.getSavedPolicies(),
      ]);
      if (summaryRes.status === 'fulfilled') setData(summaryRes.value.data || {});
      else throw new Error('Failed to load dashboard');
      if (savedRes.status === 'fulfilled') {
        setSavedPolicyIds((savedRes.value.data || []).map(p => p.id).filter(Boolean));
      }
    } catch {
      setError('Failed to load dashboard data.');
      toast.error('Failed to load dashboard');
    } finally { setLoading(false); }
  };

  const toggleSave = async (policyId) => {
    const isSaved = savedPolicyIds.includes(policyId);
    try {
      if (isSaved) await policyService.unsavePolicy(policyId);
      else await policyService.savePolicy(policyId);
      setSavedPolicyIds(prev => isSaved ? prev.filter(id => id !== policyId) : [...prev, policyId]);
      toast.success(isSaved ? 'Removed from saved' : 'Policy saved');
    } catch { toast.error('Action failed'); }
  };

  const deleteComparison = async (id) => {
    try {
      await recommendationService.deleteCompareSession(id);
      setData(prev => ({ ...prev, recent_comparisons: (prev.recent_comparisons || []).filter(c => c.id !== id) }));
      toast.success('Comparison deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const firstName = (data?.user?.full_name || user?.full_name || '').split(' ')[0];
  const stats = data?.stats || {};
  const recentViewed = data?.recently_viewed_policies || [];
  const savedPolicies = data?.saved_policies || [];
  const recentComparisons = data?.recent_comparisons || [];
  const recHistory = data?.recommendation_history || [];
  const recommendationSectionTitle = data?.recommendation_section_title || 'Recommended for You';
  const analytics = data?.analytics || {};

  // Smart insights
  const insights = [];
  if (analytics.policy_view_count > 0) insights.push(`You've viewed ${analytics.policy_view_count} polic${analytics.policy_view_count === 1 ? 'y' : 'ies'} so far`);
  if (stats.saved_policies === 0) insights.push('Save policies to compare them later');
  if (stats.comparisons > 0) insights.push(`You've run ${stats.comparisons} comparison${stats.comparisons !== 1 ? 's' : ''}`);
  if (recHistory.length > 0 && recHistory[0].recommendation_score) {
    const topScore = Math.min(Math.round(Number(recHistory[0].recommendation_score)), 100);
    insights.push(`Your top match scores ${topScore}%`);
  }
  if (recentViewed.length >= 3) insights.push('Try comparing your top viewed policies');

  const Skeleton = () => (
    <div className="pm-dash-policy-grid">
      {[1,2,3,4].map(n => (
        <div key={n} className="pm-dash-policy-card animate-pulse">
          <div style={{ height: 12, width: '40%', background: '#e2e8f0', borderRadius: 6, marginBottom: 10 }} />
          <div style={{ height: 20, width: '70%', background: '#e2e8f0', borderRadius: 6, marginBottom: 8 }} />
          <div style={{ height: 12, width: '50%', background: '#e2e8f0', borderRadius: 6, marginBottom: 16 }} />
          <div style={{ height: 12, background: '#e2e8f0', borderRadius: 6 }} />
        </div>
      ))}
    </div>
  );

  return (
    <DashboardLayout>
      <div className="pm-dashboard-page" data-testid="dashboard-page">

        {/* Header & Alerts Group (eliminates massive gap) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="pm-page-header pm-dashboard-page-header">
            <p className="pm-page-eyebrow">Dashboard</p>
            <div className="pm-dashboard-header-row">
              <h1 className="pm-page-title pm-dashboard-greeting" data-testid="dashboard-heading">
                Welcome back, <em>{firstName || 'there'}</em>
              </h1>
              <button className="pm-dash-ai-mini-btn" onClick={() => navigate('/ai-recommendations')} data-testid="open-ai-recommendations-btn" type="button">
                <span className="pm-dash-ai-mini-icon"><Sparkles className="h-3.5 w-3.5" /></span>
                <span>
                  <span className="pm-dash-ai-mini-label">AI-Powered</span>
                  <span className="pm-dash-ai-mini-title">Smart Recommendations</span>
                </span>
              </button>
            </div>
          </div>

          {error && (
            <div className="pm-dashboard-error-bar">
              <p className="text-sm text-destructive">{error}</p>
              <Button size="sm" variant="outline" onClick={fetchAll}>Retry</Button>
            </div>
          )}

          {!user?.profile?.age && (
            <div className="pm-dash-profile-nudge" data-testid="profile-alert" style={{ marginTop: 0 }}>
              <ShieldCheck className="h-4 w-4 text-accent flex-shrink-0" />
              <span>Complete your profile for better recommendations</span>
              <button className="pm-dash-nudge-cta" onClick={() => navigate('/profile')} data-testid="complete-profile-btn">
                Complete <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="pm-dash-stats" data-testid="dashboard-stats">
          {[
            { icon: Activity, label: 'Recommendations', val: stats.recommendations ?? 0, color: 'teal' },
            { icon: Bookmark, label: 'Saved Policies', val: stats.saved_policies ?? 0, color: 'orange' },
            { icon: GitCompare, label: 'Comparisons', val: stats.comparisons ?? 0, color: 'teal' },
            { icon: ShieldCheck, label: 'Profile', val: user?.profile?.age ? 'Complete' : 'Pending', color: 'orange' },
          ].map(({ icon: Icon, label, val, color }) => (
            <div key={label} className="pm-dash-stat">
              <div className={`pm-dash-stat-icon pm-dash-stat-icon--${color}`}><Icon className="h-4 w-4" /></div>
              <div>
                <p className="pm-dash-stat-num">{loading ? '—' : val}</p>
                <p className="pm-dash-stat-lbl">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          {[
            { label: 'Compare Policies', icon: GitCompare, path: '/compare' },
            { label: 'Get AI Recommendation', icon: Sparkles, path: '/ai-recommendations' },
            { label: 'Browse Categories', icon: Search, path: '/categories' },
            { label: 'View Saved', icon: Bookmark, path: '/saved' },
          ].map(({ label, icon: Icon, path }) => (
            <button key={path} onClick={() => navigate(path)} style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.5rem 1rem', borderRadius: 10, border: '1.5px solid rgba(13,148,136,0.2)',
              background: 'rgba(240,253,250,0.7)', color: '#0f766e', fontWeight: 600,
              fontSize: '.82rem', cursor: 'pointer', transition: 'all .15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(13,148,136,0.12)'; e.currentTarget.style.borderColor = 'rgba(13,148,136,0.4)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(240,253,250,0.7)'; e.currentTarget.style.borderColor = 'rgba(13,148,136,0.2)'; }}
            >
              <Icon style={{ width: 14, height: 14 }} />{label}
            </button>
          ))}
        </div>

        {/* Main Grid */}
        <div className="pm-dash-body">

          {/* Left: main content */}
          <div className="pm-dash-policies-col" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* Recently Viewed */}
            <div>
              <SectionHead title="Recently Viewed" linkLabel="Browse all" onLink={() => navigate('/policies')} />
              {loading ? <Skeleton /> : recentViewed.length === 0 ? (
                <EmptyState icon={Eye} title="Nothing viewed yet" desc="Browse policies to see them here" cta="Explore policies" onCta={() => navigate('/policies')} />
              ) : (
                <div className="pm-dash-policy-grid">
                  {recentViewed.map(p => (
                    <PolicyCard key={p.id} policy={p} isSaved={savedPolicyIds.includes(p.id)}
                      onToggleSave={cur => toggleSave(cur.id)}
                      onViewDetails={cur => navigate(`/policies/${cur.id}`)}
                      testIdPrefix="dashboard-policy" />
                  ))}
                </div>
              )}
            </div>

            {/* Saved Policies */}
            <div>
              <SectionHead title="Saved Policies" linkLabel="View all" onLink={() => navigate('/saved')} />
              {loading ? <Skeleton /> : savedPolicies.length === 0 ? (
                <EmptyState icon={Bookmark} title="No saved policies" desc="Save policies you like for quick access" cta="Browse policies" onCta={() => navigate('/policies')} />
              ) : (
                <div className="pm-dash-policy-grid">
                  {savedPolicies.slice(0, 4).map(p => (
                    <PolicyCard key={p.id} policy={p} isSaved={true}
                      onToggleSave={cur => toggleSave(cur.id)}
                      onViewDetails={cur => navigate(`/policies/${cur.id}`)}
                      testIdPrefix="saved-policy" />
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Right: sidebar */}
          <aside className="pm-dash-sidebar-col">

            {/* Recommended for You */}
            <div className="pm-dash-panel">
              <div className="pm-dash-panel-head">
                <h2 className="pm-dash-panel-title">{recommendationSectionTitle}</h2>
                <button className="pm-dash-panel-link" onClick={() => navigate('/policies')}>View all</button>
              </div>
              {loading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[1,2,3].map(n => <div key={n} style={{ height: 60, borderRadius: 10, background: '#f1f5f9', animation: 'pulse 1.5s infinite' }} />)}
                </div>
              ) : recHistory.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title={recommendationSectionTitle === 'Popular Policies' ? 'No popular policies yet' : 'No recommendations yet'}
                  desc={recommendationSectionTitle === 'Popular Policies' ? 'Policies will appear here once users interact more' : 'Get AI-powered policy suggestions'}
                  cta="View all"
                  onCta={() => navigate('/policies')}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {recHistory.slice(0, 3).map((p, i) => (
                    <button key={p.id + '-' + i} onClick={() => navigate(`/policies/${p.id}`)} style={{
                      textAlign: 'left', border: '1px solid rgba(13,148,136,0.15)',
                      borderRadius: 12, padding: '0.7rem 0.9rem', background: 'rgba(240,253,250,0.6)',
                      cursor: 'pointer', transition: 'all .15s', width: '100%',
                    }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(13,148,136,0.4)'}
                      onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(13,148,136,0.15)'}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <p style={{ fontSize: '.82rem', fontWeight: 700, color: '#0f172a', margin: 0, lineHeight: 1.3 }}>{p.name}</p>
                        {p.recommendation_score && (
                          <span style={{ fontSize: '.68rem', background: '#0d9488', color: '#fff', borderRadius: 999, padding: '2px 7px', fontWeight: 700, flexShrink: 0 }}>
                            {Math.min(Math.round(Number(p.recommendation_score)), 100)}%
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: '.72rem', color: '#64748b', margin: '3px 0 0' }}>{p.provider || p.company}</p>
                      <p style={{ fontSize: '.72rem', color: '#0d9488', fontWeight: 600, margin: '4px 0 0' }}>
                        {fmt(p.premium_annual)}/yr · {fmt(p.coverage_amount)} cover
                      </p>
                    </button>
                  ))}
                  <button onClick={() => navigate('/policies')} style={{
                    marginTop: 4, fontSize: '.78rem', fontWeight: 700, color: '#0d9488',
                    background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                  }}>View all →</button>
                </div>
              )}
            </div>

            {/* Smart Insights */}
            {!loading && insights.length > 0 && (
              <div className="pm-dash-panel">
                <div className="pm-dash-panel-head">
                  <h2 className="pm-dash-panel-title">Smart Insights</h2>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {insights.slice(0, 4).map((insight, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', padding: '0.45rem 0.6rem', borderRadius: 10, background: 'rgba(13,148,136,0.04)', border: '1px solid rgba(13,148,136,0.1)' }}>
                      <Lightbulb style={{ width: 13, height: 13, color: '#f97316', flexShrink: 0, marginTop: 2 }} />
                      <p style={{ fontSize: '.78rem', color: '#334155', margin: 0, lineHeight: 1.4 }}>{insight}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Comparisons */}
            <div className="pm-dash-panel">
              <div className="pm-dash-panel-head">
                <h2 className="pm-dash-panel-title">Recent Comparisons</h2>
                <button className="pm-dash-panel-link" onClick={() => navigate('/compare')}>Compare now</button>
              </div>
              {loading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {[1,2].map(n => <div key={n} style={{ height: 56, borderRadius: 10, background: '#f1f5f9' }} />)}
                </div>
              ) : recentComparisons.length === 0 ? (
                <EmptyState icon={GitCompare} title="No comparisons yet" desc="Compare policies side by side" cta="Start comparing" onCta={() => navigate('/compare')} />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {recentComparisons.map(c => {
                    const names = (c.policies || []).map(p => p.name).filter(Boolean);
                    const cats = [...new Set((c.policies || []).map(p => p.category).filter(Boolean))];
                    return (
                      <div key={c.id} style={{ border: '1px solid rgba(226,232,240,0.9)', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
                        <button onClick={() => navigate('/compare', { state: { comparison: c } })} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '0.6rem 0.75rem', cursor: 'pointer' }}>
                          <p style={{ fontSize: '.7rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase', letterSpacing: '.04em', margin: '0 0 3px' }}>
                            {cats.join(' · ') || 'Comparison'}
                          </p>
                          <p style={{ fontSize: '.8rem', fontWeight: 600, color: '#0f172a', margin: '0 0 3px', lineHeight: 1.3 }}>
                            {names.slice(0, 2).join(' vs ')}
                            {names.length > 2 ? ` +${names.length - 2}` : ''}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Clock style={{ width: 10, height: 10, color: '#94a3b8' }} />
                            <span style={{ fontSize: '.68rem', color: '#94a3b8' }}>{fmtDate(c.created_at)}</span>
                          </div>
                        </button>
                        <div style={{ borderTop: '1px solid rgba(226,232,240,0.6)', display: 'flex', justifyContent: 'flex-end', padding: '0.2rem 0.4rem' }}>
                          <button onClick={() => deleteComparison(c.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '3px 6px', borderRadius: 6, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 3, fontSize: '.7rem' }}
                            onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                            onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                          >
                            <Trash2 style={{ width: 11, height: 11 }} /> Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;