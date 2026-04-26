import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { policyService } from '@/services/policyService';
import DashboardLayout from '@/components/DashboardLayout';
import PolicyCard from '@/components/PolicyCard';
import { Button } from '@/components/ui/button';
import {
  Bookmark, Search, SlidersHorizontal, GitCompare, Trash2,
  CheckSquare, Square, X, ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';
import '@/styles/saved-policies.css';

// ── Custom sort dropdown (matches app theme) ───────────────────────────
const SortDropdown = ({ value, onChange }) => {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const options = [
    { value: 'saved', label: 'Recently Saved' },
    { value: 'premium_asc', label: 'Premium: Low → High' },
    { value: 'premium_desc', label: 'Premium: High → Low' },
    { value: 'coverage_desc', label: 'Coverage: High → Low' },
    { value: 'rating_desc', label: 'Rating: Best First' },
  ];
  const selected = options.find(o => o.value === value);
  return (
    <div ref={ref} style={{ position: 'relative', userSelect: 'none', minWidth: 180 }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 6, padding: '8px 13px', borderRadius: 10,
          border: '1.5px solid rgba(13,148,136,0.25)',
          background: open ? 'rgba(240,253,250,1)' : 'rgba(255,255,255,0.9)',
          color: '#0f766e', fontWeight: 600, fontSize: '.82rem', cursor: 'pointer',
          boxShadow: open ? '0 0 0 3px rgba(13,148,136,0.1)' : '0 1px 3px rgba(15,23,42,0.04)',
          transition: 'all .15s',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <SlidersHorizontal style={{ width: 13, height: 13 }} />
          {selected?.label}
        </span>
        <ChevronDown style={{ width: 13, height: 13, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 200,
          background: '#fff', borderRadius: 12, border: '1.5px solid rgba(13,148,136,0.2)',
          boxShadow: '0 8px 24px rgba(15,23,42,0.12)', overflow: 'hidden',
        }}>
          {options.map(opt => {
            const isSel = value === opt.value;
            return (
              <div
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                style={{
                  padding: '9px 13px', cursor: 'pointer', fontSize: '.8rem',
                  fontWeight: isSel ? 700 : 500,
                  color: isSel ? '#0f766e' : '#334155',
                  background: isSel ? 'rgba(204,251,241,0.5)' : 'transparent',
                  borderBottom: '1px solid rgba(226,232,240,0.4)',
                  transition: 'background .1s',
                }}
                onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = 'rgba(240,253,250,0.7)'; }}
                onMouseLeave={e => { if (!isSel) e.currentTarget.style.background = 'transparent'; }}
              >
                {opt.label}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── Page ───────────────────────────────────────────────────────────────
const SavedPoliciesPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [policies, setPolicies] = useState([]);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('saved');
  const [selected, setSelected] = useState(new Set()); // Set of policy ids (multi-select)

  useEffect(() => { fetchSavedPolicies(); }, []);

  const fetchSavedPolicies = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await policyService.getSavedPolicies();
      setPolicies(res.data || []);
    } catch {
      setError('Failed to fetch saved policies.');
      toast.error('Failed to fetch saved policies');
    } finally { setLoading(false); }
  };

  const handleUnsave = async (policyId) => {
    try {
      await policyService.unsavePolicy(policyId);
      setPolicies(prev => prev.filter(p => p.id !== policyId));
      setSelected(prev => { const n = new Set(prev); n.delete(policyId); return n; });
      toast.success('Policy removed from saved');
    } catch { toast.error('Failed to remove policy'); }
  };

  const handleUnsaveSelected = async () => {
    const ids = [...selected];
    try {
      await Promise.all(ids.map(id => policyService.unsavePolicy(id)));
      setPolicies(prev => prev.filter(p => !ids.includes(p.id)));
      setSelected(new Set());
      toast.success(`Removed ${ids.length} polic${ids.length > 1 ? 'ies' : 'y'}`);
    } catch { toast.error('Failed to remove some policies'); }
  };

  const handleCompareSelected = () => {
    const toCompare = policies.filter(p => selected.has(p.id)).slice(0, 3);
    navigate('/compare', { state: { policies: toCompare } });
  };

  const toggleSelect = (id) => {
    setSelected(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(p => p.id)));
  };

  // Filter + Sort
  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let list = policies;
    if (q) list = list.filter(p =>
      String(p.name || '').toLowerCase().includes(q) ||
      String(p.company?.company_name || p.company || '').toLowerCase().includes(q) ||
      String(p.provider || '').toLowerCase().includes(q)
    );
    switch (sortBy) {
      case 'premium_asc':  return [...list].sort((a, b) => (a.premium_annual || 0) - (b.premium_annual || 0));
      case 'premium_desc': return [...list].sort((a, b) => (b.premium_annual || 0) - (a.premium_annual || 0));
      case 'coverage_desc': return [...list].sort((a, b) => (b.coverage_amount || 0) - (a.coverage_amount || 0));
      case 'rating_desc':  return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
      default: return list;
    }
  }, [policies, searchQuery, sortBy]);

  const anySelected = selected.size > 0;
  const allSelected = filtered.length > 0 && selected.size === filtered.length;

  const selectedPoliciesList = policies.filter(p => selected.has(p.id));
  const selectedCategories = new Set(selectedPoliciesList.map(p => p.category));
  const hasMixedCategories = selectedCategories.size > 1;
  const isCompareDisabled = selected.size > 3 || hasMixedCategories;
  
  let compareTooltip = 'Compare selected';
  if (selected.size > 3) compareTooltip = 'Select up to 3 to compare';
  else if (hasMixedCategories) compareTooltip = 'Can only compare policies from the same category';

  return (
    <DashboardLayout>
      <div className="space-y-6 pm-saved-page" data-testid="saved-policies-page" style={{ position: 'relative' }}>

        {error && (
          <div className="card-flat border-destructive/40 bg-destructive/5 flex items-center justify-between gap-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" onClick={fetchSavedPolicies}>Retry</Button>
          </div>
        )}

        {/* Header */}
        <div>
          <p className="pm-page-eyebrow">Collection</p>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <h1 className="pm-page-title" data-testid="saved-heading">Saved <em>Policies</em></h1>
              <p className="pm-page-sub">
                {policies.length} bookmarked polic{policies.length !== 1 ? 'ies' : 'y'}
              </p>
            </div>
            {!loading && policies.length > 0 && (
              <button
                onClick={() => navigate('/compare')}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                  padding: '0.5rem 1.1rem', borderRadius: 10,
                  border: '1.5px solid rgba(13,148,136,0.25)',
                  background: 'rgba(240,253,250,0.8)', color: '#0f766e',
                  fontWeight: 600, fontSize: '.82rem', cursor: 'pointer',
                  transition: 'all .15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(13,148,136,0.1)'; e.currentTarget.style.borderColor = 'rgba(13,148,136,0.4)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(240,253,250,0.8)'; e.currentTarget.style.borderColor = 'rgba(13,148,136,0.25)'; }}
              >
                <GitCompare style={{ width: 14, height: 14 }} />
                Compare Policies
              </button>
            )}
          </div>
        </div>

        {/* Toolbar: Search + Sort + Select All */}
        {!loading && policies.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            {/* Search */}
            <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
              <Search style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: '#94a3b8' }} />
              <input
                placeholder="Search by name or company…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                data-testid="saved-search"
                style={{
                  width: '100%', padding: '8px 12px 8px 34px', borderRadius: 10,
                  border: '1.5px solid rgba(13,148,136,0.22)', fontSize: '.85rem',
                  background: 'rgba(255,255,255,0.9)', outline: 'none', color: '#0f172a',
                  transition: 'border-color .15s',
                }}
                onFocus={e => e.target.style.borderColor = 'rgba(13,148,136,0.5)'}
                onBlur={e => e.target.style.borderColor = 'rgba(13,148,136,0.22)'}
              />
            </div>

            {/* Sort */}
            <SortDropdown value={sortBy} onChange={setSortBy} />

            {/* Select All toggle */}
            <button
              onClick={toggleSelectAll}
              data-testid="select-all-btn"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                padding: '8px 12px', borderRadius: 10, cursor: 'pointer',
                border: `1.5px solid ${allSelected ? 'rgba(13,148,136,0.4)' : 'rgba(203,213,225,0.8)'}`,
                background: allSelected ? 'rgba(204,251,241,0.4)' : '#fff',
                color: allSelected ? '#0f766e' : '#64748b',
                fontWeight: 600, fontSize: '.8rem', transition: 'all .15s',
              }}
            >
              {allSelected
                ? <CheckSquare style={{ width: 14, height: 14 }} />
                : <Square style={{ width: 14, height: 14 }} />}
              {allSelected ? 'Deselect All' : 'Select All'}
            </button>

            {/* Result count */}
            <span style={{ fontSize: '.78rem', color: '#94a3b8', marginLeft: 'auto' }}>
              {filtered.length} result{filtered.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}

        {/* Loading skeleton */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(n => (
              <div key={n} className="card-flat animate-pulse h-40" />
            ))}
          </div>
        ) : policies.length === 0 ? (
          /* Empty state */
          <div className="card-flat pm-saved-empty-state" data-testid="no-saved-policies">
            <div className="pm-saved-empty-orb" aria-hidden="true">
              <Bookmark className="h-10 w-10 pm-saved-empty-icon" />
            </div>
            <h3 className="pm-saved-empty-title">No saved policies yet</h3>
            <p className="pm-saved-empty-sub">
              Bookmark policies to access them quickly when you need them.
            </p>
            <div className="pm-saved-empty-actions">
              <Button onClick={() => navigate('/policies')} className="btn-pill bg-primary hover:bg-primary/90" data-testid="browse-policies-btn">
                Explore Policies
              </Button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          /* Search no results */
          <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
            <p style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a', margin: '0 0 8px' }}>No policies match "{searchQuery}"</p>
            <button onClick={() => setSearchQuery('')} style={{ fontSize: '.82rem', color: '#0d9488', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              Clear search
            </button>
          </div>
        ) : (
          /* Policy grid using existing PolicyCard */
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(policy => {
              const isSelected = selected.has(policy.id);
              return (
                <div
                  key={policy.id}
                  data-testid={`saved-policy-${policy.id}`}
                  style={{ position: 'relative' }}
                >
                  {/* Multi-select checkbox overlay */}
                  <button
                    onClick={() => toggleSelect(policy.id)}
                    data-testid={`select-policy-${policy.id}`}
                    title={isSelected ? 'Deselect' : 'Select'}
                    style={{
                      position: 'absolute', top: 10, left: 10, zIndex: 10,
                      width: 22, height: 22, borderRadius: 6,
                      border: `2px solid ${isSelected ? '#0d9488' : 'rgba(203,213,225,0.9)'}`,
                      background: isSelected ? '#0d9488' : 'rgba(255,255,255,0.92)',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all .15s', boxShadow: '0 1px 4px rgba(15,23,42,0.1)',
                    }}
                  >
                    {isSelected && (
                      <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                        <path d="M2 5.5L4.5 8L9 3" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>

                  {/* Card with selection ring */}
                  <div style={{
                    outline: isSelected ? '2px solid rgba(13,148,136,0.5)' : '2px solid transparent',
                    borderRadius: 16, transition: 'outline-color .15s',
                  }}>
                    <PolicyCard
                      policy={policy}
                      isSaved={true}
                      onToggleSave={() => handleUnsave(policy.id)}
                      onViewDetails={(p) => navigate(`/policies/${p.id}`)}
                      testIdPrefix="saved-policy"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Sticky multi-select action bar */}
        {anySelected && (
          <div
            data-testid="bulk-action-bar"
            style={{
              position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
              zIndex: 300, background: '#0f172a', color: '#fff',
              borderRadius: 14, padding: '0.7rem 1rem',
              display: 'flex', alignItems: 'center', gap: '0.75rem',
              boxShadow: '0 8px 32px rgba(15,23,42,0.28)',
              animation: 'pm-bar-slide-up 0.2s ease',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ fontSize: '.82rem', fontWeight: 600, opacity: 0.85 }}>
              {selected.size} selected
            </span>
            <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.15)' }} />
            {isCompareDisabled && (
              <span style={{ fontSize: '.7rem', color: '#fca5a5', maxWidth: 150, whiteSpace: 'normal', lineHeight: 1.2 }}>
                {compareTooltip}
              </span>
            )}
            <button
              onClick={handleCompareSelected}
              disabled={isCompareDisabled}
              title={compareTooltip}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                padding: '6px 14px', borderRadius: 8, cursor: isCompareDisabled ? 'not-allowed' : 'pointer',
                background: isCompareDisabled ? 'rgba(255,255,255,0.08)' : 'rgba(13,148,136,0.9)',
                color: '#fff', border: 'none', fontWeight: 700, fontSize: '.8rem',
                opacity: isCompareDisabled ? 0.5 : 1, transition: 'all .15s',
              }}
              data-testid="compare-selected-btn"
            >
              <GitCompare style={{ width: 13, height: 13 }} />
              Compare {selected.size > 3 ? '(max 3)' : `(${selected.size})`}
            </button>
            <button
              onClick={handleUnsaveSelected}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                padding: '6px 14px', borderRadius: 8, cursor: 'pointer',
                background: 'rgba(239,68,68,0.18)', color: '#fca5a5',
                border: '1px solid rgba(239,68,68,0.3)', fontWeight: 700, fontSize: '.8rem',
                transition: 'all .15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.32)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.18)'}
              data-testid="remove-selected-btn"
            >
              <Trash2 style={{ width: 13, height: 13 }} />
              Remove
            </button>
            <button
              onClick={() => setSelected(new Set())}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)', padding: '4px' }}
              title="Clear selection"
            >
              <X style={{ width: 14, height: 14 }} />
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default SavedPoliciesPage;