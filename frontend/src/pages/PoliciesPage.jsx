import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { policyService } from '@/services/policyService';
import DashboardLayout from '@/components/DashboardLayout';
import PolicyCard from '@/components/PolicyCard';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import '@/styles/policies-page.css';

const PoliciesPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [policies, setPolicies] = useState([]);
  const [filteredPolicies, setFilteredPolicies] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [categories, setCategories] = useState([]);
  const [sortBy, setSortBy] = useState('relevance');
  const [filters, setFilters] = useState({
    category: '',
    search: '',
    minCoverage: '',
    maxPremium: '',
    minRating: '',
  });
  const [advancedDraft, setAdvancedDraft] = useState({
    minCoverage: '',
    maxPremium: '',
    minRating: '',
  });
  const debounceRef = useRef(null);
  const [savedPolicies, setSavedPolicies] = useState([]);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const LIMIT = 9;

  useEffect(() => {
    const initialCategory = (searchParams.get('category') || '').toLowerCase();
    if (initialCategory && initialCategory !== 'all') {
      setFilters((prev) => ({ ...prev, category: initialCategory }));
    }
  }, [searchParams]);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchPolicies(filters, 1);
    if (user) {
      fetchSavedPolicies();
    }
  }, [filters, user]);

  useEffect(() => {
    filterPolicies();
  }, [policies, sortBy]);

  const fetchCategories = async () => {
    setLoadingCategories(true);
    try {
      const response = await policyService.getCategories();
      setCategories(response.data || []);
    } catch (error) {
      toast.error('Failed to load categories');
    } finally {
      setLoadingCategories(false);
    }
  };

  const fetchPolicies = async (activeFilters, page = currentPage) => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: LIMIT };
      if (activeFilters.category && activeFilters.category !== 'all') {
        params.category = activeFilters.category;
      }
      if (activeFilters.search) params.search = activeFilters.search;
      if (activeFilters.minCoverage) params.min_coverage = Number(activeFilters.minCoverage);
      if (activeFilters.maxPremium)  params.max_premium  = Number(activeFilters.maxPremium);

      const response = await policyService.getPolicies(params);
      const resData = response.data;

      if (resData && resData.data && resData.total !== undefined) {
        // Paginated response
        setPolicies(resData.data);
        setTotalPages(resData.total_pages || 1);
        setTotalCount(resData.total || 0);
        setCurrentPage(resData.page || page);
      } else {
        // Fallback: flat array (shouldn't happen if page param sent)
        const list = Array.isArray(resData) ? resData : [];
        setPolicies(list);
        setTotalPages(1);
        setTotalCount(list.length);
        setCurrentPage(1);
      }
    } catch (error) {
      setError('Failed to fetch policies.');
      toast.error('Failed to fetch policies');
    } finally {
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const fetchSavedPolicies = async () => {
    try {
      const response = await policyService.getSavedPolicies();
      setSavedPolicies(response.data.map(p => p.id));
    } catch (error) {
      console.error('Failed to fetch saved policies:', error);
    }
  };

  const filterPolicies = () => {
    const filtered = [...policies];

    if (sortBy === 'premium_asc') {
      filtered.sort((a, b) => Number(a.premium_annual || 0) - Number(b.premium_annual || 0));
    } else if (sortBy === 'premium_desc') {
      filtered.sort((a, b) => Number(b.premium_annual || 0) - Number(a.premium_annual || 0));
    } else if (sortBy === 'coverage_desc') {
      filtered.sort((a, b) => Number(b.coverage_amount || 0) - Number(a.coverage_amount || 0));
    } else if (sortBy === 'rating_desc') {
      filtered.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    } else if (sortBy === 'claim_desc') {
      filtered.sort((a, b) => Number(b.claim_settlement_ratio || 0) - Number(a.claim_settlement_ratio || 0));
    }

    setFilteredPolicies(filtered);
  };

  // Debounced search
  const handleSearchChange = (val) => {
    setSearchInput(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setCurrentPage(1);
      setFilters(prev => ({ ...prev, search: val.trim() }));
    }, 300);
  };

  const handleAdvancedApply = () => {
    setCurrentPage(1);
    setFilters(prev => ({
      ...prev,
      minCoverage: advancedDraft.minCoverage,
      maxPremium: advancedDraft.maxPremium,
      minRating: advancedDraft.minRating,
    }));
  };

  const handleClearAllFilters = () => {
    setSearchInput('');
    setSortBy('relevance');
    setCurrentPage(1);
    setAdvancedDraft({ minCoverage: '', maxPremium: '', minRating: '' });
    setFilters({ category: '', search: '', minCoverage: '', maxPremium: '', minRating: '' });
  };

  const removeFilter = (key) => {
    setCurrentPage(1);
    setFilters(prev => ({ ...prev, [key]: '' }));
    if (key === 'search') setSearchInput('');
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    fetchPolicies(filters, page);
  };

  // Generate page numbers to show (smart window)
  const getPageNumbers = () => {
    const pages = [];
    const delta = 2;
    const left = Math.max(1, currentPage - delta);
    const right = Math.min(totalPages, currentPage + delta);
    if (left > 1) { pages.push(1); if (left > 2) pages.push('...'); }
    for (let i = left; i <= right; i++) pages.push(i);
    if (right < totalPages) { if (right < totalPages - 1) pages.push('...'); pages.push(totalPages); }
    return pages;
  };

  const handleSavePolicy = async (policyId) => {
    if (!user) {
      toast.error('Please login to save policies');
      return;
    }

    try {
      if (savedPolicies.includes(policyId)) {
        await policyService.unsavePolicy(policyId);
        setSavedPolicies(savedPolicies.filter(id => id !== policyId));
        toast.success('Policy removed from saved');
      } else {
        await policyService.savePolicy(policyId);
        setSavedPolicies([...savedPolicies, policyId]);
        toast.success('Policy saved successfully');
      }
    } catch (error) {
      toast.error('Failed to save policy');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pm-policies-page" data-testid="policies-page">
        {error ? (
          <div className="card-flat border-destructive/40 bg-destructive/5 flex items-center justify-between gap-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" onClick={() => fetchPolicies(filters)}>Retry</Button>
          </div>
        ) : null}

        <div>
          <p className="pm-page-eyebrow">Policies</p>
          <h1 className="pm-page-title" data-testid="policies-heading">Insurance <em>Policies</em></h1>
          <p className="pm-page-sub">
            Browse and compare policies from India's leading insurance providers
          </p>
        </div>

        {/* ── Search & Filter Card ── */}
        <div className="pm-policies-controls-card">

          {/* Search bar */}
          <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
            <Search style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: '#94a3b8', pointerEvents: 'none' }} />
            <input
              placeholder="Search policies, companies, categories…"
              value={searchInput}
              onChange={e => handleSearchChange(e.target.value)}
              data-testid="search-input"
              style={{
                width: '100%', padding: '10px 42px', borderRadius: 12,
                border: '1.5px solid rgba(13,148,136,0.25)', fontSize: '.9rem',
                background: 'rgba(255,255,255,0.9)', outline: 'none', color: '#0f172a',
                transition: 'border-color .15s, box-shadow .15s', boxSizing: 'border-box',
              }}
              onFocus={e => { e.target.style.borderColor = '#0d9488'; e.target.style.boxShadow = '0 0 0 3px rgba(13,148,136,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(13,148,136,0.25)'; e.target.style.boxShadow = 'none'; }}
            />
            {loading && <Loader2 style={{ position: 'absolute', right: 38, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: '#0d9488', animation: 'spin 1s linear infinite' }} />}
            {searchInput && (
              <button onClick={() => handleSearchChange('')} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 2 }}>
                <X style={{ width: 14, height: 14 }} />
              </button>
            )}
          </div>

          {/* Primary filters row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            {/* Category */}
            <Select value={filters.category || 'all'} onValueChange={v => { setCurrentPage(1); setFilters(prev => ({ ...prev, category: v === 'all' ? '' : v })); }} disabled={loadingCategories}>
              <SelectTrigger className="bg-white/50 h-9" style={{ minWidth: 160, borderRadius: 10, border: '1.5px solid rgba(13,148,136,0.22)', fontSize: '.83rem' }} data-testid="category-filter">
                <SelectValue placeholder={loadingCategories ? 'Loading…' : 'All Categories'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(c => <SelectItem key={c.id || c.slug || c.name} value={c.slug || c.name}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="bg-white/50 h-9" style={{ minWidth: 185, borderRadius: 10, border: '1.5px solid rgba(13,148,136,0.22)', fontSize: '.83rem' }} data-testid="sort-filter">
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ color: '#94a3b8', fontSize: '.8rem' }}>Sort:</span><SelectValue placeholder="Relevance" /></div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="relevance">Relevance</SelectItem>
                <SelectItem value="premium_asc">Premium – Low to High</SelectItem>
                <SelectItem value="premium_desc">Premium – High to Low</SelectItem>
                <SelectItem value="coverage_desc">Coverage – High to Low</SelectItem>
                <SelectItem value="rating_desc">Rating – High to Low</SelectItem>
                <SelectItem value="claim_desc">Claim Settlement – High to Low</SelectItem>
              </SelectContent>
            </Select>

            {/* Advanced toggle */}
            <button
              onClick={() => setShowAdvancedFilters(p => !p)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 13px',
                borderRadius: 10, border: `1.5px solid ${showAdvancedFilters ? '#0d9488' : 'rgba(13,148,136,0.22)'}`,
                background: showAdvancedFilters ? 'rgba(204,251,241,0.5)' : '#fff',
                color: showAdvancedFilters ? '#0f766e' : '#64748b', fontWeight: 600, fontSize: '.83rem', cursor: 'pointer',
                transition: 'all .15s',
              }}
            >
              <SlidersHorizontal style={{ width: 14, height: 14 }} />
              {showAdvancedFilters ? 'Hide Filters' : 'More Filters'}
              {(filters.minCoverage || filters.maxPremium || filters.minRating) && (
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#0d9488', flexShrink: 0 }} />
              )}
            </button>

            {/* Result count */}
            <span className="pm-policies-result-count" style={{ marginLeft: 'auto' }}>
              {totalCount > 0 ? `Showing ${filteredPolicies.length} of ${totalCount}` : `${filteredPolicies.length} results`}
            </span>

            {/* Clear all */}
            {(filters.search || filters.category || filters.minCoverage || filters.maxPremium || filters.minRating) && (
              <button onClick={handleClearAllFilters} data-testid="clear-filters-btn"
                style={{ fontSize: '.75rem', fontWeight: 700, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}>
                Clear All
              </button>
            )}
          </div>

          {/* Advanced panel */}
          {showAdvancedFilters && (
            <div style={{ marginTop: '0.75rem', padding: '0.9rem', borderRadius: 12, border: '1.5px solid rgba(13,148,136,0.15)', background: 'rgba(240,253,250,0.4)', display: 'flex', flexWrap: 'wrap', gap: '0.7rem', alignItems: 'flex-end' }}>
              <div style={{ flex: '1 1 160px' }}>
                <label style={{ fontSize: '.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: 5 }}>Min Coverage (₹)</label>
                <input type="number" min="0" placeholder="e.g. 500000" value={advancedDraft.minCoverage}
                  onChange={e => setAdvancedDraft(p => ({ ...p, minCoverage: e.target.value }))}
                  style={{ width: '100%', padding: '8px 11px', borderRadius: 9, border: '1.5px solid rgba(13,148,136,0.22)', fontSize: '.83rem', background: '#fff', outline: 'none', boxSizing: 'border-box' }} />
              </div>
              <div style={{ flex: '1 1 160px' }}>
                <label style={{ fontSize: '.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: 5 }}>Max Premium/yr (₹)</label>
                <input type="number" min="0" placeholder="e.g. 20000" value={advancedDraft.maxPremium}
                  onChange={e => setAdvancedDraft(p => ({ ...p, maxPremium: e.target.value }))}
                  style={{ width: '100%', padding: '8px 11px', borderRadius: 9, border: '1.5px solid rgba(13,148,136,0.22)', fontSize: '.83rem', background: '#fff', outline: 'none', boxSizing: 'border-box' }} />
              </div>
              <div style={{ flex: '1 1 140px' }}>
                <label style={{ fontSize: '.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em', display: 'block', marginBottom: 5 }}>Min Rating</label>
                <div style={{ display: 'flex', gap: 5 }}>
                  {['', '3', '4', '4.5'].map(r => (
                    <button key={r} onClick={() => setAdvancedDraft(p => ({ ...p, minRating: r }))}
                      style={{ flex: 1, padding: '7px 4px', borderRadius: 8, border: '1.5px solid', fontSize: '.78rem', fontWeight: 700, cursor: 'pointer', transition: 'all .12s',
                        borderColor: advancedDraft.minRating === r ? '#0d9488' : 'rgba(203,213,225,0.8)',
                        background: advancedDraft.minRating === r ? '#0d9488' : '#fff',
                        color: advancedDraft.minRating === r ? '#fff' : '#64748b', }}>
                      {r === '' ? 'Any' : `${r}★`}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={handleAdvancedApply}
                style={{ padding: '8px 18px', borderRadius: 10, border: 'none', background: '#0d9488', color: '#fff', fontWeight: 700, fontSize: '.83rem', cursor: 'pointer' }}>
                Apply
              </button>
            </div>
          )}

          {/* Active filter chips */}
          {(filters.search || filters.category || filters.minCoverage || filters.maxPremium || filters.minRating) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.6rem' }} data-testid="active-filters">
              {filters.search && <span className="pm-filter-chip-removable">Search: {filters.search} <button onClick={() => removeFilter('search')}><X style={{ width: 10, height: 10 }} /></button></span>}
              {filters.category && <span className="pm-filter-chip-removable">Category: {filters.category} <button onClick={() => removeFilter('category')}><X style={{ width: 10, height: 10 }} /></button></span>}
              {filters.minCoverage && <span className="pm-filter-chip-removable">Coverage ≥ ₹{Number(filters.minCoverage).toLocaleString()} <button onClick={() => removeFilter('minCoverage')}><X style={{ width: 10, height: 10 }} /></button></span>}
              {filters.maxPremium && <span className="pm-filter-chip-removable">Premium ≤ ₹{Number(filters.maxPremium).toLocaleString()} <button onClick={() => removeFilter('maxPremium')}><X style={{ width: 10, height: 10 }} /></button></span>}
              {filters.minRating && <span className="pm-filter-chip-removable">Rating ≥ {filters.minRating}★ <button onClick={() => removeFilter('minRating')}><X style={{ width: 10, height: 10 }} /></button></span>}
            </div>
          )}
        </div>

        {/* Policies Grid */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-flat animate-pulse">
                <div className="h-4 w-20 bg-secondary rounded mb-3" />
                <div className="h-5 w-2/3 bg-secondary rounded mb-2" />
                <div className="h-4 w-1/2 bg-secondary rounded mb-4" />
                <div className="h-4 w-full bg-secondary rounded mb-2" />
                <div className="h-4 w-full bg-secondary rounded" />
              </div>
            ))}
          </div>
        ) : filteredPolicies.length === 0 ? (
          <div className="card-flat text-center py-12" data-testid="no-policies">
            <p className="text-muted-foreground">No policies found matching your criteria</p>
            <Button className="mt-4" variant="outline" onClick={() => fetchPolicies(filters)}>Retry</Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPolicies.map((policy) => (
              <PolicyCard
                key={policy.id}
                policy={policy}
                isSaved={savedPolicies.includes(policy.id)}
                onToggleSave={(currentPolicy) => handleSavePolicy(currentPolicy.id)}
                onViewDetails={(currentPolicy) => navigate(`/policies/${currentPolicy.id}`)}
                testIdPrefix="policy-card"
              />
            ))}
          </div>
        )}

        {/* ── Pagination ───────────────────────────────────────────── */}
        {!loading && totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', flexWrap: 'wrap', paddingTop: '0.5rem' }} data-testid="pagination">
            {/* Prev */}
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              data-testid="prev-page-btn"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                padding: '7px 14px', borderRadius: 10, fontSize: '.82rem', fontWeight: 600,
                border: '1.5px solid rgba(13,148,136,0.25)',
                background: currentPage === 1 ? '#f8fafc' : '#fff',
                color: currentPage === 1 ? '#94a3b8' : '#0f766e',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                transition: 'all .15s',
              }}
            >
              <ChevronLeft style={{ width: 14, height: 14 }} /> Prev
            </button>

            {/* Page numbers */}
            {getPageNumbers().map((p, i) =>
              p === '...' ? (
                <span key={`ellipsis-${i}`} style={{ padding: '7px 6px', color: '#94a3b8', fontSize: '.82rem' }}>…</span>
              ) : (
                <button
                  key={p}
                  onClick={() => handlePageChange(p)}
                  data-testid={`page-btn-${p}`}
                  style={{
                    width: 36, height: 36, borderRadius: 10, fontSize: '.82rem', fontWeight: 700,
                    border: '1.5px solid',
                    borderColor: p === currentPage ? '#0d9488' : 'rgba(13,148,136,0.2)',
                    background: p === currentPage ? '#0d9488' : '#fff',
                    color: p === currentPage ? '#fff' : '#0f766e',
                    cursor: 'pointer', transition: 'all .15s',
                  }}
                >
                  {p}
                </button>
              )
            )}

            {/* Next */}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              data-testid="next-page-btn"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                padding: '7px 14px', borderRadius: 10, fontSize: '.82rem', fontWeight: 600,
                border: '1.5px solid rgba(13,148,136,0.25)',
                background: currentPage === totalPages ? '#f8fafc' : '#fff',
                color: currentPage === totalPages ? '#94a3b8' : '#0f766e',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                transition: 'all .15s',
              }}
            >
              Next <ChevronRight style={{ width: 14, height: 14 }} />
            </button>

            {/* Page info */}
            <span style={{ fontSize: '.75rem', color: '#94a3b8', marginLeft: 8 }}>
              Page {currentPage} of {totalPages}
            </span>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PoliciesPage;