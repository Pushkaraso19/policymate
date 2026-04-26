import React, { useRef, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { policyService } from '@/services/policyService';
import { recommendationService } from '@/services/recommendationService';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { GitCompare, Layers3, X, CheckCircle2, ChevronDown, History, Search, ChevronLeft, Clock, GitBranch } from 'lucide-react';
import PolicyCard from '@/components/PolicyCard';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { toast } from 'sonner';
import '@/styles/compare-page.css';
import '@/styles/ai-recommendations.css';

// ── Custom styled plan dropdown ────────────────────────────────────────
const PlanDropdown = ({ plans, selectedPlan, onChange }) => {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);
  const fmt = (v) => `₹${Number(v || 0).toLocaleString()}`;
  const label = selectedPlan
    ? `${selectedPlan.name} — ${selectedPlan.coverage ? fmt(selectedPlan.coverage) : '?'}${selectedPlan.tenure ? ` · ${selectedPlan.tenure}yr` : ''}`
    : 'Select Plan';
  return (
    <div ref={ref} style={{ position: 'relative', userSelect: 'none' }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 6, padding: '7px 12px', borderRadius: 10,
          border: '1.5px solid rgba(13,148,136,0.4)',
          background: open ? 'rgba(240,253,250,1)' : 'rgba(240,253,250,0.7)',
          color: '#0f766e', fontWeight: 600, fontSize: '.78rem', cursor: 'pointer',
          boxShadow: open ? '0 0 0 3px rgba(13,148,136,0.12)' : '0 1px 4px rgba(13,148,136,0.08)',
          transition: 'all .15s ease',
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
        <ChevronDown style={{ width: 14, height: 14, flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 100,
          background: '#fff', borderRadius: 12, border: '1.5px solid rgba(13,148,136,0.25)',
          boxShadow: '0 8px 24px rgba(15,23,42,0.12)', overflow: 'hidden',
        }}>
          {plans.map((pl) => {
            const isSel = selectedPlan?.name === pl.name;
            return (
              <div
                key={pl.name}
                onClick={() => { onChange(pl); setOpen(false); }}
                style={{
                  padding: '9px 12px', cursor: 'pointer', fontSize: '.8rem', fontWeight: isSel ? 700 : 500,
                  color: isSel ? '#0f766e' : '#334155',
                  background: isSel ? 'rgba(204,251,241,0.5)' : 'transparent',
                  borderBottom: '1px solid rgba(226,232,240,0.6)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  transition: 'background .12s',
                }}
                onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = 'rgba(240,253,250,0.6)'; }}
                onMouseLeave={e => { if (!isSel) e.currentTarget.style.background = 'transparent'; }}
              >
                <span>{pl.name}</span>
                <span style={{ color: '#0d9488', fontWeight: 700 }}>
                  {pl.coverage ? fmt(pl.coverage) : ''}{pl.tenure ? ` · ${pl.tenure}yr` : ''}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── Custom styled filter dropdown ────────────────────────────────────────
const FilterDropdown = ({ options, value, onChange, placeholder, width = 140 }) => {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);
  
  const selectedOption = options.find(o => String(o.value) === String(value));
  const label = selectedOption ? selectedOption.label : placeholder;
  
  return (
    <div ref={ref} style={{ position: 'relative', userSelect: 'none', minWidth: width }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 6, padding: '7.5px 12px', borderRadius: 10,
          border: '1.5px solid rgba(13,148,136,0.3)',
          background: open ? 'rgba(240,253,250,1)' : 'rgba(255,255,255,0.9)',
          color: (selectedOption && value !== '') ? '#0f766e' : '#64748b', 
          fontWeight: (selectedOption && value !== '') ? 600 : 500, 
          fontSize: '.82rem', cursor: 'pointer',
          boxShadow: open ? '0 0 0 3px rgba(13,148,136,0.12)' : '0 1px 3px rgba(15,23,42,0.04)',
          transition: 'all .15s ease',
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
        <ChevronDown style={{ width: 14, height: 14, flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 100,
          background: '#fff', borderRadius: 12, border: '1.5px solid rgba(13,148,136,0.25)',
          boxShadow: '0 8px 24px rgba(15,23,42,0.12)', overflow: 'hidden',
        }}>
          {options.map((opt) => {
            const isSel = String(value) === String(opt.value);
            return (
              <div
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                style={{
                  padding: '8px 12px', cursor: 'pointer', fontSize: '.8rem', fontWeight: isSel ? 700 : 500,
                  color: isSel ? '#0f766e' : '#334155',
                  background: isSel ? 'rgba(204,251,241,0.5)' : 'transparent',
                  borderBottom: '1px solid rgba(226,232,240,0.4)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  transition: 'background .12s',
                }}
                onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = 'rgba(240,253,250,0.6)'; }}
                onMouseLeave={e => { if (!isSel) e.currentTarget.style.background = 'transparent'; }}
              >
                <span>{opt.label}</span>
                {isSel && <CheckCircle2 style={{ width: 14, height: 14, color: '#0d9488' }} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const ComparePage = () => {
  const location = useLocation();
  const hasPrefilledFromDetail = useRef(false);
  const [loading, setLoading] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [policies, setPolicies] = useState([]);
  const [selectedPolicies, setSelectedPolicies] = useState([]);
  const [detailedPolicies, setDetailedPolicies] = useState({});  // id → full detail
  const [selectedPlans, setSelectedPlans] = useState({});         // id → plan object
  const [selectedAddons, setSelectedAddons] = useState({});       // id → array of addon objects
  const [age, setAge] = useState(30);                             // global age for premium calculation
  const [cardsPage, setCardsPage] = useState(1);
  const [comparisonHistory, setComparisonHistory] = useState([]);
  const [activeHistoryId, setActiveHistoryId] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, mode: null, entryId: null });
  const [error, setError] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);   // collapsible sidebar
  const [searchQuery, setSearchQuery] = useState('');       // policy search
  const [filterRating, setFilterRating] = useState('');     // min rating filter
  const [filterMaxPremium, setFilterMaxPremium] = useState(''); // max premium filter
  const [filterMinCoverage, setFilterMinCoverage] = useState(''); // min coverage filter
  const [hospitalsCache, setHospitalsCache] = useState({}); // id → hospital[]

  const cardsPerPage = 6;

  const normalizeCategoryValue = (value) => String(value || '').trim().toLowerCase().replace(/[_\s]+/g, '-');
  const categoryValue = (category) => category?.slug || category?.name || '';
  const prettyCategory = (value) => String(value || '').replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const resolveCategoryFromPolicy = (policyCategory, allCategories) => {
    const normalizedPolicyCategory = normalizeCategoryValue(policyCategory);
    const matchedCategory = allCategories.find((category) => {
      const slug = normalizeCategoryValue(category.slug);
      const name = normalizeCategoryValue(category.name);
      return slug === normalizedPolicyCategory || name === normalizedPolicyCategory;
    });

    return matchedCategory ? categoryValue(matchedCategory) : policyCategory;
  };

  const historyCategoryTitle = (entry) => {
    const uniqueCategories = [...new Set((entry.policies || []).map((p) => p.category).filter(Boolean))];
    if (uniqueCategories.length === 0) return 'Comparison';
    if (uniqueCategories.length === 1) return prettyCategory(uniqueCategories[0]);
    return 'Mixed Categories';
  };

  const historyPolicyDescription = (entry) => {
    const names = (entry.policies || []).map((p) => p.name).filter(Boolean);
    if (!names.length) return `${entry.policy_ids?.length || 0} policies`;
    return names.join(', ');
  };

  const fetchPoliciesForCategory = async (category, preselectPolicyId = null) => {
    if (!category) {
      setPolicies([]);
      setSelectedPolicies([]);
      setCardsPage(1);
      return;
    }

    setLoadingPolicies(true);
    try {
      const response = await policyService.getPolicies({ category });
      const categoryPolicies = response.data || [];
      setPolicies(categoryPolicies);
      setCardsPage(1);

      if (preselectPolicyId) {
        const initialPolicyIndex = categoryPolicies.findIndex((policy) => String(policy.id) === String(preselectPolicyId));
        const initialPolicy = initialPolicyIndex >= 0 ? categoryPolicies[initialPolicyIndex] : null;
        if (initialPolicy) {
          hasPrefilledFromDetail.current = true;
          setSelectedPolicies([initialPolicy]);
          setCardsPage(Math.floor(initialPolicyIndex / cardsPerPage) + 1);
        }
      }
    } catch (e) {
      setError('Failed to fetch policies for this category.');
      toast.error('Failed to fetch category policies');
    } finally {
      setLoadingPolicies(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    setError('');
    setLoadingCategories(true);
    try {
      const [categoriesResponse, historyResponse] = await Promise.all([
        policyService.getCategories(),
        recommendationService.getCompareHistory(),
      ]);

      const loadedCategories = categoriesResponse.data || [];
      setCategories(loadedCategories);
      setComparisonHistory(historyResponse.data || []);

      const comparePolicyId = location.state?.comparePolicyId;
      if (comparePolicyId && !hasPrefilledFromDetail.current) {
        try {
          const response = await policyService.getPolicyById(comparePolicyId);
          const policyFromDetail = response.data;
          const preselectedCategory = resolveCategoryFromPolicy(policyFromDetail?.category, loadedCategories);
          if (preselectedCategory) {
            setSelectedCategory(preselectedCategory);
            await fetchPoliciesForCategory(preselectedCategory, comparePolicyId);
          }
        } catch (prefillError) {
          console.error('Failed to prefill compare policy:', prefillError);
        }
      }
    } catch (e) {
      setError('Failed to fetch compare data.');
      toast.error('Failed to fetch compare data');
    } finally {
      setLoading(false);
      setLoadingCategories(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const addPolicy = async (policyId) => {
    if (selectedPolicies.length >= 3) {
      toast.error('You can compare up to 3 policies at a time');
      return;
    }
    const policy = policies.find((p) => String(p.id) === String(policyId));
    if (policy && !selectedPolicies.find((p) => String(p.id) === String(policyId))) {
      setSelectedPolicies((prev) => [...prev, policy]);
      if (!detailedPolicies[policyId]) {
        try {
          const { data } = await policyService.getPolicyById(policyId);
          setDetailedPolicies((prev) => ({ ...prev, [policyId]: data }));
          if (data.plans?.length > 0) {
            setSelectedPlans((prev) => ({ ...prev, [policyId]: data.plans[0] }));
          }
        } catch { /* non-critical */ }
      }
      // Fetch hospitals separately (new API returns {hospital_count, hospitals:[]})
      if (!hospitalsCache[policyId]) {
        try {
          const { data: hosp } = await policyService.getPolicyHospitals(policyId);
          // Handle both old array format and new object format
          const normalized = Array.isArray(hosp)
            ? hosp
            : (hosp?.hospitals || []);
          setHospitalsCache((prev) => ({ ...prev, [policyId]: normalized }));
        } catch { setHospitalsCache((prev) => ({ ...prev, [policyId]: [] })); }
      }
    }
  };

  const removePolicy = (policyId) => {
    setSelectedPolicies((prev) => prev.filter((p) => String(p.id) !== String(policyId)));
    setDetailedPolicies((prev) => { const n = { ...prev }; delete n[policyId]; return n; });
    setSelectedPlans((prev) => { const n = { ...prev }; delete n[policyId]; return n; });
    setSelectedAddons((prev) => { const n = { ...prev }; delete n[policyId]; return n; });
    setHospitalsCache((prev) => { const n = { ...prev }; delete n[policyId]; return n; });
  };

  // ── Premium helpers (same logic as PolicyDetailPage) ──────────────────────
  const fmt = (v) => `₹${Number(v || 0).toLocaleString()}`;

  const getPremiumForPolicy = (policy) => {
    const detail = detailedPolicies[policy.id];
    if (!detail) return { annual: policy.premium_annual || 0, monthly: policy.premium_monthly || 0 };
    const rules = detail.premium_rules || [];
    const matchedRule = rules.find((r) => age >= (r.age_min ?? 0) && age <= (r.age_max ?? 999)) || rules[0] || null;
    const basePremiumRaw = matchedRule ? matchedRule.premium_amount : (detail.premium_annual || policy.premium_annual || 0);
    const baseCoverage = Number(detail.coverage_amount || policy.coverage_amount || 1);
    const plan = selectedPlans[policy.id];
    const selectedCoverage = plan?.coverage ? Number(plan.coverage) : baseCoverage;
    const baseAnnual = baseCoverage > 0 ? basePremiumRaw * (selectedCoverage / baseCoverage) : basePremiumRaw;
    
    // Addons
    const addonsTotal = (selectedAddons[policy.id] || []).reduce((sum, a) => sum + Number(a.addon_price || a.price || 0), 0);
    const annual = baseAnnual + addonsTotal;
    
    return { annual: Math.round(annual), monthly: Math.round(annual / 12) };
  };

  // ── Best-Value computation ────────────────────────────────────────────────
  const bestValueId = (() => {
    if (selectedPolicies.length < 2) return null;
    let best = null, bestScore = -Infinity;
    for (const p of selectedPolicies) {
      const { annual } = getPremiumForPolicy(p);
      const coverage = Number((selectedPlans[p.id]?.coverage) || p.coverage_amount || 0);
      const csr = Number(p.claim_settlement_ratio || 0);
      const score = (coverage / 1e6) * 0.4 + (csr / 100) * 0.4 - (annual / 50000) * 0.2;
      if (score > bestScore) { bestScore = score; best = p.id; }
    }
    return best;
  })();

  const handleCategoryChange = (value) => {
    setSelectedCategory(value);
    setSelectedPolicies([]);
    fetchPoliciesForCategory(value);
  };

  const saveComparison = async () => {
    if (selectedPolicies.length < 2) {
      toast.error('Select at least 2 policies to save comparison');
      return;
    }

    try {
      // Build full state JSON so we can restore exactly on load
      const comparisonData = {
        category: selectedCategory,
        policies: selectedPolicies.map((p) => ({
          policy_id: p.id,
          selected_plan_name: selectedPlans[p.id]?.name || null,
          selected_plan_coverage: selectedPlans[p.id]?.coverage || null,
          selected_addons: (selectedAddons[p.id] || []),
        })),
        age: age,
      };

      await recommendationService.createCompareSession(
        selectedPolicies.map((p) => p.id),
        `Comparison ${new Date().toLocaleString()}`,
        comparisonData,
      );
      toast.success('Comparison saved');
      fetchData();
    } catch (e) {
      toast.error('Failed to save comparison');
    }
  };

  const handleHistorySelect = async (entry) => {
    const restoredPolicies = (entry.policies || []).slice(0, 3);
    if (!restoredPolicies.length) {
      toast.error('No policies found in this comparison');
      return;
    }

    setSelectedPolicies(restoredPolicies);
    setActiveHistoryId(entry.id);

    // Restore selected plans from saved comparison_data if available
    const compData = entry.comparison_data;
    if (compData?.policies?.length) {
      if (compData.age) setAge(compData.age);
      
      const planRestores = {};
      const addonRestores = {};
      
      for (const savedEntry of compData.policies) {
        const pid = savedEntry.policy_id;
        if (!pid) continue;
        // Fetch full detail if not cached
        let detail = detailedPolicies[pid];
        if (!detail) {
          try {
            const { data } = await policyService.getPolicyById(pid);
            detail = data;
            setDetailedPolicies((prev) => ({ ...prev, [pid]: data }));
          } catch { /* skip */ }
        }
        if (detail?.plans?.length) {
          const matchedPlan = detail.plans.find(pl => pl.name === savedEntry.selected_plan_name)
            || detail.plans[0];
          planRestores[pid] = matchedPlan;
        }
        if (savedEntry.selected_addons) {
          addonRestores[pid] = savedEntry.selected_addons;
        }
        // Fetch hospitals if not cached
        if (!hospitalsCache[pid]) {
          try {
            const { data: hosp } = await policyService.getPolicyHospitals(pid);
            const normalized = Array.isArray(hosp) ? hosp : (hosp?.hospitals || []);
            setHospitalsCache((prev) => ({ ...prev, [pid]: normalized }));
          } catch { setHospitalsCache((prev) => ({ ...prev, [pid]: [] })); }
        }
      }
      if (Object.keys(planRestores).length) setSelectedPlans((prev) => ({ ...prev, ...planRestores }));
      if (Object.keys(addonRestores).length) setSelectedAddons((prev) => ({ ...prev, ...addonRestores }));
    } else {
      // Fallback: load details for each policy
      for (const p of restoredPolicies) {
        if (!detailedPolicies[p.id]) {
          try {
            const { data } = await policyService.getPolicyById(p.id);
            setDetailedPolicies((prev) => ({ ...prev, [p.id]: data }));
            if (data.plans?.length) setSelectedPlans((prev) => ({ ...prev, [p.id]: data.plans[0] }));
          } catch { /* skip */ }
        }
        if (!hospitalsCache[p.id]) {
          try {
            const { data: hosp } = await policyService.getPolicyHospitals(p.id);
            const normalized = Array.isArray(hosp) ? hosp : (hosp?.hospitals || []);
            setHospitalsCache((prev) => ({ ...prev, [p.id]: normalized }));
          } catch { setHospitalsCache((prev) => ({ ...prev, [p.id]: [] })); }
        }
      }
    }

    const uniqueCategories = [...new Set(restoredPolicies.map((p) => p.category).filter(Boolean))];
    if (uniqueCategories.length === 1) {
      const category = uniqueCategories[0];
      setSelectedCategory(category);
      await fetchPoliciesForCategory(category);
    }

    const tableShell = document.querySelector('[data-testid="comparison-table-shell"]');
    if (tableShell) {
      tableShell.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const deleteHistoryItem = async (entryId) => {
    try {
      await recommendationService.deleteCompareSession(entryId);
      setComparisonHistory((prev) => prev.filter((item) => item.id !== entryId));
      if (activeHistoryId === entryId) {
        setActiveHistoryId(null);
      }
      toast.success('Comparison deleted');
    } catch (e) {
      toast.error('Failed to delete comparison');
    }
  };

  const clearAllHistory = async () => {
    try {
      await Promise.all(comparisonHistory.map((item) => recommendationService.deleteCompareSession(item.id)));
      setComparisonHistory([]);
      setActiveHistoryId(null);
      toast.success('All comparisons deleted');
    } catch (e) {
      toast.error('Failed to clear history');
    }
  };

  const openDeleteConfirmation = (entryId) => {
    setConfirmDialog({ open: true, mode: 'single', entryId });
  };

  const openClearAllConfirmation = () => {
    setConfirmDialog({ open: true, mode: 'all', entryId: null });
  };

  const closeConfirmation = () => {
    setConfirmDialog({ open: false, mode: null, entryId: null });
  };

  const handleConfirmAction = async () => {
    if (confirmDialog.mode === 'single' && confirmDialog.entryId != null) {
      await deleteHistoryItem(confirmDialog.entryId);
    } else if (confirmDialog.mode === 'all') {
      await clearAllHistory();
    }
    closeConfirmation();
  };

  // All features across selected policies (union set)
  const allFeatureNames = [...new Set(
    selectedPolicies.flatMap((p) => (detailedPolicies[p.id]?.features || []).map((f) => f.name || f.feature_name).filter(Boolean))
  )].slice(0, 10);

  // All addon names across selected policies (union set)
  const allAddonNames = [...new Set(
    selectedPolicies.flatMap((p) => (detailedPolicies[p.id]?.addons || []).map((a) => a.name || a.addon_name).filter(Boolean))
  )].slice(0, 8);

  // Filtered policies for picker (search + filters)
  const filteredPolicies = policies.filter((p) => {
    const q = searchQuery.toLowerCase();
    if (q && !p.name?.toLowerCase().includes(q) && !p.provider?.toLowerCase().includes(q)) return false;
    if (filterRating && Number(p.rating || 0) < Number(filterRating)) return false;
    if (filterMaxPremium && Number(p.premium_annual || 0) > Number(filterMaxPremium)) return false;
    if (filterMinCoverage && Number(p.coverage_amount || 0) < Number(filterMinCoverage)) return false;
    return true;
  });

  const totalCardsPages = Math.max(1, Math.ceil(filteredPolicies.length / cardsPerPage));
  const cardsStartIndex = (cardsPage - 1) * cardsPerPage;
  const paginatedPolicies = filteredPolicies.slice(cardsStartIndex, cardsStartIndex + cardsPerPage);

  const chatRailWidth = historyOpen ? 400 : 72;

  return (
    <DashboardLayout>
      <div
        className={`pm-compare-page pm-ai-page ${historyOpen ? 'pm-chat-expanded' : 'pm-chat-collapsed'}`}
        data-testid="compare-page"
        style={{ '--pm-chat-rail-width': `${chatRailWidth}px` }}
      >
        <div>
          <p className="pm-page-eyebrow">Compare</p>
          <h1 className="pm-page-title" data-testid="compare-heading">Compare <em>Policies</em></h1>
          <p className="pm-page-sub">Compare up to 3 policies side-by-side</p>
        </div>

        <div className="pm-compare-layout">
          <div className="space-y-6 pm-compare-main">
            {error ? (
              <div className="card-flat border-destructive/40 bg-destructive/5 flex items-center justify-between gap-3">
                <p className="text-sm text-destructive">{error}</p>
                <Button size="sm" variant="outline" onClick={fetchData}>Retry</Button>
              </div>
            ) : null}

            <div className="card-flat pm-compare-table-shell" data-testid="comparison-table-shell">
              <div className="pm-compare-table-head">
                <h3 className="pm-compare-table-title">Comparison Table</h3>
                <Button
                  className="btn-pill pm-compare-save-btn"
                  size="sm"
                  onClick={saveComparison}
                  disabled={selectedPolicies.length < 2}
                  data-testid="save-comparison-top-btn"
                >
                  Save Comparison Session
                </Button>
              </div>

              {selectedPolicies.length === 0 ? (
                <div className="text-center py-10" data-testid="no-comparison">
                  <GitCompare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">Add at least one policy card to start comparison</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full" data-testid="comparison-table">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-4 px-4 font-semibold min-w-[170px]">Policy Attributes</th>
                        {selectedPolicies.map((policy) => {
                          const isBest = bestValueId === policy.id;
                          return (
                            <th key={policy.id} className="text-left py-4 px-4 min-w-[240px] pm-compare-policy-head">
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    {isBest && (
                                      <span style={{ fontSize: '.68rem', fontWeight: 700, color: '#0f766e', background: 'rgba(13,148,136,0.1)', borderRadius: 999, padding: '2px 8px', display: 'inline-block', marginBottom: 4 }}>
                                        👑 Best Value
                                      </span>
                                    )}
                                    <p className="font-semibold">{policy.name}</p>
                                    <p className="text-xs text-muted-foreground">{policy.provider}</p>
                                  </div>
                                  <button onClick={() => removePolicy(policy.id)} className="p-1 rounded-full hover:bg-secondary transition-colors" data-testid={`remove-policy-${policy.id}`}>
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>
                                {/* Per-policy plan selector — custom dropdown */}
                                {(detailedPolicies[policy.id]?.plans || []).length > 1 && (
                                  <PlanDropdown
                                    plans={detailedPolicies[policy.id].plans}
                                    selectedPlan={selectedPlans[policy.id]}
                                    onChange={(plan) => setSelectedPlans(prev => ({ ...prev, [policy.id]: plan }))}
                                  />
                                )}
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {/* ── Static fields ── */}
                      {[
                        { label: 'Provider', render: (p) => p.provider || '—' },
                        { label: 'Category', render: (p) => p.category || '—' },
                      ].map(({ label, render }) => (
                        <tr key={label} className="border-b border-border hover:bg-secondary/30 transition-colors">
                          <td className="py-3 px-4 font-medium text-sm pm-compare-row-label">{label}</td>
                          {selectedPolicies.map((p) => <td key={p.id} className="py-3 px-4 text-sm">{render(p)}</td>)}
                        </tr>
                      ))}

                      {/* ── Selected Coverage ── */}
                      <tr className="border-b border-border hover:bg-secondary/30 transition-colors">
                        <td className="py-3 px-4 font-medium text-sm pm-compare-row-label">Coverage (Selected Plan)</td>
                        {selectedPolicies.map((p) => {
                          const cov = selectedPlans[p.id]?.coverage || p.coverage_amount;
                          const maxCov = Math.max(...selectedPolicies.map(sp => Number(selectedPlans[sp.id]?.coverage || sp.coverage_amount || 0)));
                          const isTop = Number(cov) === maxCov && maxCov > 0;
                          return <td key={p.id} className="py-3 px-4 text-sm" style={isTop ? { color: '#0d9488', fontWeight: 700 } : {}}>{fmt(cov)}{isTop && ' ✓'}</td>;
                        })}
                      </tr>

                      {/* ── Dynamic Premiums ── */}
                      {[['Annual Premium', 'annual'], ['Monthly Premium', 'monthly']].map(([label, key]) => {
                        const vals = selectedPolicies.map(p => getPremiumForPolicy(p)[key]);
                        const minVal = Math.min(...vals);
                        return (
                          <tr key={label} className="border-b border-border hover:bg-secondary/30 transition-colors">
                            <td className="py-3 px-4 font-medium text-sm pm-compare-row-label">{label}</td>
                            {selectedPolicies.map((p, i) => {
                              const val = vals[i];
                              const isCheapest = val === minVal && minVal > 0;
                              return <td key={p.id} className="py-3 px-4 text-sm" style={isCheapest ? { color: '#0d9488', fontWeight: 700 } : {}}>{fmt(val)}{isCheapest && ' ✓'}</td>;
                            })}
                          </tr>
                        );
                      })}

                      {/* ── Rating & CSR ── */}
                      {[
                        { label: 'Rating', vals: selectedPolicies.map(p => Number(p.rating || 0)), fmt: v => `${v.toFixed(1)}/5`, higher: true },
                        { label: 'Claim Settlement', vals: selectedPolicies.map(p => Number(p.claim_settlement_ratio || 0)), fmt: v => `${v.toFixed(1)}%`, higher: true },
                      ].map(({ label, vals, fmt: fmtFn, higher }) => {
                        const best = higher ? Math.max(...vals) : Math.min(...vals);
                        return (
                          <tr key={label} className="border-b border-border hover:bg-secondary/30 transition-colors">
                            <td className="py-3 px-4 font-medium text-sm pm-compare-row-label">{label}</td>
                            {vals.map((v, i) => {
                              const isBest = v === best && best > 0;
                              return <td key={selectedPolicies[i].id} className="py-3 px-4 text-sm" style={isBest ? { color: '#0d9488', fontWeight: 700 } : {}}>{fmtFn(v)}{isBest && ' ✓'}</td>;
                            })}
                          </tr>
                        );
                      })}

                      {/* ── Reviews Summary ── */}
                      <tr className="border-b border-border hover:bg-secondary/30 transition-colors">
                        <td className="py-3 px-4 font-medium text-sm pm-compare-row-label">Reviews</td>
                        {selectedPolicies.map((p) => {
                          const reviews = detailedPolicies[p.id]?.reviews || [];
                          const avg = reviews.length ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1) : null;
                          return <td key={p.id} className="py-3 px-4 text-sm">{avg ? `⭐ ${avg} · ${reviews.length} review${reviews.length !== 1 ? 's' : ''}` : '—'}</td>;
                        })}
                      </tr>

                      {/* ── Hospital Network (from hospitalsCache) ── */}
                      <tr className="border-b border-border hover:bg-secondary/30 transition-colors">
                        <td className="py-3 px-4 font-medium text-sm pm-compare-row-label">Network Hospitals</td>
                        {selectedPolicies.map((p) => {
                          const hosp = hospitalsCache[p.id];
                          if (hosp === undefined) {
                            return <td key={p.id} className="py-3 px-4 text-sm"><span style={{ color: '#94a3b8' }}>Loading…</span></td>;
                          }
                          if (!hosp.length) return <td key={p.id} className="py-3 px-4 text-sm">—</td>;
                          const shown = hosp.slice(0, 3);
                          const extra = hosp.length - shown.length;
                          return (
                            <td key={p.id} className="py-3 px-4 text-sm">
                              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{hosp.length} hospitals</div>
                              {shown.map((h, i) => (
                                <div key={i} style={{ fontSize: '.75rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#0d9488', flexShrink: 0, display: 'inline-block' }} />
                                  {h.hospital_name || h.name || 'Hospital'}
                                </div>
                              ))}
                              {extra > 0 && <div style={{ fontSize: '.72rem', color: '#94a3b8', marginTop: 2 }}>+{extra} more</div>}
                            </td>
                          );
                        })}
                      </tr>

                      {/* ── Feature-by-feature ── */}
                      {allFeatureNames.length > 0 && (
                        <tr className="border-b border-border bg-secondary/10">
                          <td colSpan={selectedPolicies.length + 1} className="py-2 px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Key Features</td>
                        </tr>
                      )}
                      {allFeatureNames.map((fname) => (
                        <tr key={fname} className="border-b border-border hover:bg-secondary/30 transition-colors">
                          <td className="py-2 px-4 text-xs pm-compare-row-label" style={{ paddingLeft: '1.5rem' }}>{fname}</td>
                          {selectedPolicies.map((p) => {
                            const features = detailedPolicies[p.id]?.features || [];
                            const f = features.find(ft => (ft.name || ft.feature_name) === fname);
                            return (
                              <td key={p.id} className="py-2 px-4 text-xs">
                                {f ? (
                                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <CheckCircle2 style={{ width: 12, height: 12, color: '#0d9488', flexShrink: 0 }} />
                                    {f.value || f.feature_value || '✓'}
                                  </span>
                                ) : <span style={{ color: '#94a3b8' }}>—</span>}
                              </td>
                            );
                          })}
                        </tr>
                      ))}

                      {/* ── Add-ons ── */}
                      {allAddonNames.length > 0 && (
                        <tr className="border-b border-border bg-secondary/10">
                          <td colSpan={selectedPolicies.length + 1} className="py-2 px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Optional Add-ons</td>
                        </tr>
                      )}
                      {allAddonNames.map((aname) => (
                        <tr key={aname} className="border-b border-border hover:bg-secondary/30 transition-colors">
                          <td className="py-2 px-4 text-xs pm-compare-row-label" style={{ paddingLeft: '1.5rem' }}>{aname}</td>
                          {selectedPolicies.map((p) => {
                            const addons = detailedPolicies[p.id]?.addons || [];
                            const a = addons.find(ad => (ad.name || ad.addon_name) === aname);
                            
                            const isSelected = (selectedAddons[p.id] || []).some(sel => (sel.name || sel.addon_name) === aname);
                            const toggleAddon = () => {
                              if (!a) return;
                              setSelectedAddons(prev => {
                                const policyAddons = prev[p.id] || [];
                                if (isSelected) {
                                  return { ...prev, [p.id]: policyAddons.filter(sel => (sel.name || sel.addon_name) !== aname) };
                                } else {
                                  return { ...prev, [p.id]: [...policyAddons, a] };
                                }
                              });
                            };
                            
                            return (
                              <td key={p.id} className="py-2 px-4 text-xs" style={{ cursor: a ? 'pointer' : 'default' }} onClick={toggleAddon}>
                                {a ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <div style={{
                                      width: 14, height: 14, borderRadius: 3, border: '1px solid #0d9488',
                                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                                      background: isSelected ? '#0d9488' : 'transparent',
                                      transition: 'all 0.15s'
                                    }}>
                                      {isSelected && <CheckCircle2 style={{ width: 10, height: 10, color: '#fff' }} />}
                                    </div>
                                    <span style={{ color: isSelected ? '#0d9488' : '#f97316', fontWeight: 600 }}>
                                      +{fmt(a.addon_price ?? a.price ?? 0)}
                                    </span>
                                  </div>
                                ) : <span style={{ color: '#94a3b8' }}>—</span>}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card-flat pm-compare-picker-shell">
              <div className="pm-compare-step-head">
                <span className="pm-compare-step-chip">Step 1</span>
                <h3 className="font-semibold text-lg">Select Category</h3>
              </div>
              <Select
                value={selectedCategory || undefined}
                onValueChange={handleCategoryChange}
                disabled={loadingCategories}
              >
                <SelectTrigger className="bg-white/50" data-testid="compare-category-filter">
                  <SelectValue placeholder={loadingCategories ? 'Loading categories...' : 'Choose a category'} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id || category.slug || category.name} value={categoryValue(category)}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="pm-compare-step-head mt-5" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="pm-compare-step-chip">Step 2</span>
                  <h3 className="font-semibold text-lg">Pick Policies From This Category</h3>
                </div>
                <span style={{ fontSize: '.75rem', color: '#94a3b8' }}>{selectedPolicies.length}/3 selected</span>
              </div>

              {/* Search + Filters */}
              {selectedCategory && !loadingPolicies && policies.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem', alignItems: 'center' }}>
                  <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
                    <Search style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 14, height: 14, color: '#94a3b8' }} />
                    <input
                      placeholder="Search by name or company…"
                      value={searchQuery}
                      onChange={e => { setSearchQuery(e.target.value); setCardsPage(1); }}
                      style={{
                        width: '100%', padding: '7px 12px 7px 32px', borderRadius: 10,
                        border: '1.5px solid rgba(13,148,136,0.25)', fontSize: '.85rem',
                        background: 'rgba(255,255,255,0.9)', outline: 'none',
                      }}
                      data-testid="compare-search"
                    />
                  </div>
                  <FilterDropdown
                    value={filterRating}
                    onChange={v => { setFilterRating(v); setCardsPage(1); }}
                    options={[
                      { value: '', label: 'All Ratings' },
                      { value: '4', label: '4+ ★' },
                      { value: '3', label: '3+ ★' },
                    ]}
                    placeholder="All Ratings"
                    width={110}
                  />
                  <FilterDropdown
                    value={filterMaxPremium}
                    onChange={v => { setFilterMaxPremium(v); setCardsPage(1); }}
                    options={[
                      { value: '', label: 'Any Premium' },
                      { value: '10000', label: 'Up to ₹10K/yr' },
                      { value: '25000', label: 'Up to ₹25K/yr' },
                      { value: '50000', label: 'Up to ₹50K/yr' },
                      { value: '100000', label: 'Up to ₹1L/yr' },
                    ]}
                    placeholder="Any Premium"
                    width={140}
                  />
                  <FilterDropdown
                    value={filterMinCoverage}
                    onChange={v => { setFilterMinCoverage(v); setCardsPage(1); }}
                    options={[
                      { value: '', label: 'Any Coverage' },
                      { value: '200000', label: '₹2L+ Coverage' },
                      { value: '500000', label: '₹5L+ Coverage' },
                      { value: '1000000', label: '₹10L+ Coverage' },
                      { value: '5000000', label: '₹50L+ Coverage' },
                    ]}
                    placeholder="Any Coverage"
                    width={145}
                  />
                  {(searchQuery || filterRating || filterMaxPremium || filterMinCoverage) && (
                    <button onClick={() => { setSearchQuery(''); setFilterRating(''); setFilterMaxPremium(''); setFilterMinCoverage(''); setCardsPage(1); }}
                      style={{ fontSize: '.75rem', color: '#94a3b8', cursor: 'pointer', background: 'none', border: 'none', padding: '4px 6px' }}>Clear</button>
                  )}
                  <span style={{ fontSize: '.75rem', color: '#94a3b8', marginLeft: 'auto' }}>{filteredPolicies.length} result{filteredPolicies.length !== 1 ? 's' : ''}</span>
                </div>
              )}

              {!selectedCategory ? (
                <div className="pm-compare-empty-picker">
                  <Layers3 className="h-10 w-10 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Select a category first to view policy cards.</p>
                </div>
              ) : loadingPolicies ? (
                <div className={`pm-compare-cards-grid ${historyOpen ? 'grid-cols-2' : ''}`} data-testid="policy-cards-loading">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="pm-compare-policy-card pm-compare-policy-card-skeleton" />
                  ))}
                </div>
              ) : policies.length === 0 ? (
                <div className="pm-compare-empty-picker">
                  <p className="text-sm text-muted-foreground">No policies found in this category.</p>
                </div>
              ) : filteredPolicies.length === 0 ? (
                <div className="pm-compare-empty-picker">
                  <p className="text-sm text-muted-foreground">No policies match your filters.</p>
                </div>
              ) : (
                <div className={`pm-compare-cards-grid ${historyOpen ? 'grid-cols-2' : ''}`} data-testid="policy-cards-grid">
                  {paginatedPolicies.map((policy) => {
                    const selected = selectedPolicies.some((p) => String(p.id) === String(policy.id));
                    const atLimit = selectedPolicies.length >= 3;
                    return (
                      <div key={policy.id} style={{ position: 'relative' }}>
                        <PolicyCard
                          policy={policy}
                          showSaveButton={false}
                          viewLabel={selected ? 'Remove' : 'Add to Compare'}
                          onViewDetails={() => selected ? removePolicy(policy.id) : addPolicy(policy.id)}
                          testIdPrefix="compare-card"
                        />
                        {selected && (
                          <div style={{
                            position: 'absolute', top: 8, right: 8,
                            background: '#0d9488', color: '#fff', borderRadius: '50%',
                            width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <CheckCircle2 style={{ width: 12, height: 12 }} />
                          </div>
                        )}
                        {!selected && atLimit && (
                          <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.6)', borderRadius: 'inherit', cursor: 'not-allowed' }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedCategory && !loadingPolicies && policies.length > cardsPerPage ? (
                <div className="pm-compare-pagination" data-testid="policy-cards-pagination">
                  <p className="pm-compare-pagination-meta">
                    Showing {cardsStartIndex + 1}-{Math.min(cardsStartIndex + cardsPerPage, policies.length)} of {policies.length}
                  </p>
                  <div className="pm-compare-pagination-controls">
                    <Button
                      variant="outline"
                      className="btn-pill pm-compare-page-btn"
                      onClick={() => setCardsPage((prev) => Math.max(1, prev - 1))}
                      disabled={cardsPage === 1}
                      data-testid="cards-page-prev"
                    >
                      Previous
                    </Button>
                    <span className="pm-compare-page-indicator">Page {cardsPage} of {totalCardsPages}</span>
                    <Button
                      variant="outline"
                      className="btn-pill pm-compare-page-btn"
                      onClick={() => setCardsPage((prev) => Math.min(totalCardsPages, prev + 1))}
                      disabled={cardsPage === totalCardsPages}
                      data-testid="cards-page-next"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="pm-compare-selection-row">
                <p className="text-xs text-muted-foreground" data-testid="selected-policies-count">
                  {selectedPolicies.length}/3 policies selected
                </p>
              </div>
            </div>
          </div>

          {/* ── Collapsible History Sidebar ── */}
          <Collapsible open={historyOpen} onOpenChange={setHistoryOpen} className="pm-chat-rail-root">
            <aside
              className={`pm-chat-rail ${historyOpen ? 'is-open' : 'is-collapsed'}`}
              data-testid="compare-history-sidebar"
            >
              <div className="pm-chat-rail-head">
                {historyOpen ? (
                  <div className="pm-chat-header-copy">
                    <div>
                      <p className="pm-chat-header-title">Recent Comparisons</p>
                      <p className="pm-chat-header-sub">View your previous sessions</p>
                    </div>
                  </div>
                ) : (
                  <CollapsibleTrigger asChild>
                    <button type="button" className="pm-chat-collapsed-shell">
                      <div className="pm-chat-rail-collapsed-label">History</div>
                      <ChevronLeft className={`h-4 w-4 pm-chat-toggle-arrow ${historyOpen ? 'is-open' : 'is-collapsed'}`} />
                    </button>
                  </CollapsibleTrigger>
                )}

                {historyOpen ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {comparisonHistory.length > 0 && (
                      <button
                        type="button"
                        className="pm-compare-history-clear-btn"
                        onClick={openClearAllConfirmation}
                        title="Clear all comparisons"
                      >
                        Clear All
                      </button>
                    )}
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="sm" className="pm-chat-collapse-btn">
                        <ChevronLeft className={`h-4 w-4 pm-chat-toggle-arrow ${historyOpen ? 'is-open' : 'is-collapsed'}`} />
                      </Button>
                    </CollapsibleTrigger>
                  </div>
                ) : null}
              </div>

              <CollapsibleContent className="pm-chat-rail-content">
                <div className="pm-chat-rail-body" style={{ padding: '1rem', overflowY: 'auto', height: 'calc(100vh - 5rem)' }}>
                  {loading ? (
                    <div className="space-y-2">
                      {[1, 2, 3].map((n) => <div key={n} className="h-16 rounded-xl bg-secondary animate-pulse" />)}
                    </div>
                  ) : comparisonHistory.length === 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', minHeight: 200, textAlign: 'center', padding: '1rem' }}>
                      <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(13,148,136,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <GitBranch style={{ width: 22, height: 22, color: '#0d9488' }} />
                      </div>
                      <p style={{ fontWeight: 700, fontSize: '.88rem', color: '#0f172a', margin: 0 }}>No saved comparisons yet</p>
                      <p style={{ fontSize: '.75rem', color: '#94a3b8', margin: 0, lineHeight: 1.4 }}>Compare policies and save them for quick access</p>
                    </div>
                  ) : (
                    <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', listStyle: 'none', margin: 0, padding: 0 }}>
                      {comparisonHistory.slice(0, 10).map((entry) => {
                        const isActive = activeHistoryId === entry.id;
                        const policyNames = (entry.policies || []).map(p => p.name).filter(Boolean);
                        const dateStr = entry.created_at
                          ? new Date(entry.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })
                          : '';
                        return (
                          <li key={entry.id}>
                            <div
                              style={{
                                borderRadius: 12,
                                border: isActive ? '1.5px solid rgba(13,148,136,0.45)' : '1px solid rgba(226,232,240,0.9)',
                                background: isActive ? 'rgba(240,253,250,0.9)' : 'rgba(255,255,255,0.9)',
                                boxShadow: isActive ? '0 4px 14px rgba(13,148,136,0.12)' : '0 1px 4px rgba(15,23,42,0.05)',
                                overflow: 'hidden',
                                transition: 'all .15s ease',
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => handleHistorySelect(entry)}
                                data-testid={`history-item-${entry.id}`}
                                style={{
                                  width: '100%', textAlign: 'left', background: 'none', border: 'none',
                                  padding: '0.7rem 0.8rem 0.5rem', cursor: 'pointer',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                                  <span style={{ fontSize: '.72rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase', letterSpacing: '.04em' }}>
                                    {historyCategoryTitle(entry)}
                                  </span>
                                  {isActive && (
                                    <span style={{ fontSize: '.65rem', background: '#0d9488', color: '#fff', borderRadius: 999, padding: '1px 7px', fontWeight: 700 }}>Active</span>
                                  )}
                                </div>
                                {policyNames.length > 0 && (
                                  <p style={{ fontSize: '.8rem', fontWeight: 600, color: '#0f172a', margin: '0 0 3px', lineHeight: 1.3 }}>
                                    {policyNames.slice(0, 2).join(' vs ')}{policyNames.length > 2 ? ` +${policyNames.length - 2}` : ''}
                                  </p>
                                )}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
                                  <Clock style={{ width: 10, height: 10, color: '#94a3b8' }} />
                                  <span style={{ fontSize: '.7rem', color: '#94a3b8' }}>{dateStr}</span>
                                </div>
                              </button>
                              <div style={{ borderTop: '1px solid rgba(226,232,240,0.7)', display: 'flex', justifyContent: 'flex-end', padding: '0.25rem 0.4rem' }}>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); openDeleteConfirmation(entry.id); }}
                                  title="Delete"
                                  data-testid={`delete-history-${entry.id}`}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '3px 6px', borderRadius: 6, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 3, fontSize: '.7rem', transition: 'color .12s' }}
                                  onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                                  onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                                >
                                  <X style={{ width: 12, height: 12 }} /> Delete
                                </button>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </CollapsibleContent>
            </aside>
          </Collapsible>
        </div>

        <AlertDialog open={confirmDialog.open} onOpenChange={(open) => !open && closeConfirmation()}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {confirmDialog.mode === 'all' ? 'Clear all comparisons?' : 'Delete this comparison?'}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {confirmDialog.mode === 'all'
                  ? `This will permanently remove all ${comparisonHistory.length} saved comparisons.`
                  : 'This will permanently remove this saved comparison.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmAction}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {confirmDialog.mode === 'all' ? 'Clear All' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
};

export default ComparePage;
