import axios from 'axios';

const USE_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

const MOCK_USERS_KEY = 'pm_mock_users';
const MOCK_CURRENT_USER_KEY = 'pm_mock_current_user';
const MOCK_SAVED_KEY = 'pm_mock_saved_policies';
const MOCK_COMPARISONS_KEY = 'pm_mock_comparisons';

const MOCK_POLICIES = [
  {
    id: 'p-health-1',
    name: 'Arogya Supreme Plus',
    provider: 'Care Insurance',
    category: 'health',
    coverage_amount: 1000000,
    premium_monthly: 1333,
    premium_annual: 16000,
    key_features: ['Cashless hospitalization', 'No-claim bonus', 'Day-care procedures', 'Pre and post hospitalization'],
    eligibility: { min_age: 18, max_age: 65 },
    description: 'Balanced family health cover with strong hospital network and annual health checkups.',
    rating: 4.6,
    claim_settlement_ratio: 95.2,
  },
  {
    id: 'p-health-2',
    name: 'Health Secure Elite',
    provider: 'Niva Bupa',
    category: 'health',
    coverage_amount: 500000,
    premium_monthly: 875,
    premium_annual: 10500,
    key_features: ['Room rent freedom', 'Tele-consultation', 'Maternity add-on', 'Restore benefit'],
    eligibility: { min_age: 18, max_age: 70 },
    description: 'Affordable health plan with modern digital services and restoration benefits.',
    rating: 4.4,
    claim_settlement_ratio: 93.8,
  },
  {
    id: 'p-life-1',
    name: 'Life Protect Max',
    provider: 'HDFC Life',
    category: 'life',
    coverage_amount: 10000000,
    premium_monthly: 1250,
    premium_annual: 14000,
    key_features: ['High sum assured', 'Accidental death rider', 'Critical illness option', 'Tax savings'],
    eligibility: { min_age: 18, max_age: 60 },
    description: 'High-value term life insurance with optional riders for enhanced protection.',
    rating: 4.7,
    claim_settlement_ratio: 98.5,
  },
  {
    id: 'p-life-2',
    name: 'Smart Income Shield',
    provider: 'ICICI Prudential',
    category: 'life',
    coverage_amount: 7500000,
    premium_monthly: 1050,
    premium_annual: 12600,
    key_features: ['Monthly payout option', 'Flexible tenure', 'Terminal illness cover', 'Waiver of premium'],
    eligibility: { min_age: 21, max_age: 55 },
    description: 'Term insurance with income-style payout for long-term family stability.',
    rating: 4.5,
    claim_settlement_ratio: 97.1,
  },
  {
    id: 'p-vehicle-1',
    name: 'Comprehensive Car Guard',
    provider: 'ICICI Lombard',
    category: 'vehicle',
    coverage_amount: 1200000,
    premium_monthly: 550,
    premium_annual: 6600,
    key_features: ['Zero depreciation', 'Roadside assistance', 'Cashless garages', 'Engine protection'],
    eligibility: { vehicle_type: 'car', vehicle_age_max: 15 },
    description: 'Complete motor protection with wide cashless network and useful add-ons.',
    rating: 4.3,
    claim_settlement_ratio: 90.4,
  },
  {
    id: 'p-home-1',
    name: 'Home Secure Prime',
    provider: 'Bajaj Allianz',
    category: 'home',
    coverage_amount: 5000000,
    premium_monthly: 460,
    premium_annual: 5500,
    key_features: ['Structure + contents cover', 'Natural calamity protection', 'Burglary cover', 'Temporary accommodation'],
    eligibility: { property_type: 'owned_or_rented' },
    description: 'Comprehensive home insurance that protects structure and valuables.',
    rating: 4.2,
    claim_settlement_ratio: 88.9,
  },
];

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));
const makeResponse = (data) => ({ data });

const readJSON = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const writeJSON = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const normalizeProfile = (profile = {}) => ({
  age: profile.age || '',
  gender: profile.gender || '',
  occupation: profile.occupation || '',
  annual_income: profile.annual_income || '',
  family_size: profile.family_size || '',
  city: profile.city || '',
  state: profile.state || '',
});

const getCurrentUser = () => readJSON(MOCK_CURRENT_USER_KEY, null);

const setCurrentUser = (user) => {
  writeJSON(MOCK_CURRENT_USER_KEY, user);
};

const buildToken = (email) => `demo-token-${email}`;

const demoAuthAPI = {
  async register(email, password, full_name) {
    await delay();
    const users = readJSON(MOCK_USERS_KEY, []);
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return Promise.reject({ response: { data: { detail: 'Email already registered' } } });
    }

    const user = {
      id: `user-${Date.now()}`,
      email,
      password,
      full_name,
      profile: normalizeProfile(),
    };

    users.push(user);
    writeJSON(MOCK_USERS_KEY, users);
    const { password: _password, ...safeUser } = user;
    setCurrentUser(safeUser);
    return makeResponse({ token: buildToken(email), user: { id: user.id, email: user.email, full_name: user.full_name, profile: user.profile } });
  },

  async login(email, password) {
    await delay();
    const users = readJSON(MOCK_USERS_KEY, []);
    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!user) {
      return Promise.reject({ response: { data: { detail: 'Invalid email or password' } } });
    }

    setCurrentUser({ id: user.id, email: user.email, full_name: user.full_name, profile: user.profile || normalizeProfile() });
    return makeResponse({
      token: buildToken(email),
      user: { id: user.id, email: user.email, full_name: user.full_name, profile: user.profile || normalizeProfile() },
    });
  },

  async getMe() {
    await delay(100);
    const user = getCurrentUser();
    if (!user) {
      return Promise.reject({ response: { status: 401, data: { detail: 'Not authenticated' } } });
    }
    return makeResponse(user);
  },
};

const demoProfileAPI = {
  async updateProfile(profileData) {
    await delay();
    const current = getCurrentUser();
    if (!current) {
      return Promise.reject({ response: { status: 401, data: { detail: 'Not authenticated' } } });
    }

    const updated = {
      ...current,
      full_name: profileData.full_name || current.full_name,
      profile: {
        ...normalizeProfile(current.profile),
        ...profileData,
      },
    };

    setCurrentUser(updated);

    const users = readJSON(MOCK_USERS_KEY, []);
    const nextUsers = users.map((u) => (u.id === updated.id ? { ...u, ...updated, password: u.password } : u));
    writeJSON(MOCK_USERS_KEY, nextUsers);

    return makeResponse(updated);
  },
};

const demoPoliciesAPI = {
  async getPolicies(params = {}) {
    await delay(120);
    const { category, min_coverage, max_premium } = params;
    let filtered = [...MOCK_POLICIES];

    if (category && category !== 'all') {
      filtered = filtered.filter((p) => p.category === category);
    }
    if (min_coverage) {
      filtered = filtered.filter((p) => p.coverage_amount >= Number(min_coverage));
    }
    if (max_premium) {
      filtered = filtered.filter((p) => p.premium_annual <= Number(max_premium));
    }

    return makeResponse(filtered);
  },

  async getPolicy(policyId) {
    await delay(120);
    const policy = MOCK_POLICIES.find((p) => p.id === policyId);
    if (!policy) {
      return Promise.reject({ response: { status: 404, data: { detail: 'Policy not found' } } });
    }
    return makeResponse(policy);
  },
};

const getSavedIds = () => readJSON(MOCK_SAVED_KEY, []);
const setSavedIds = (ids) => writeJSON(MOCK_SAVED_KEY, ids);

const demoSavedPoliciesAPI = {
  async savePolicy(policyId) {
    await delay(80);
    const ids = getSavedIds();
    if (!ids.includes(policyId)) {
      ids.push(policyId);
      setSavedIds(ids);
    }
    return makeResponse({ message: 'Policy saved successfully', saved: true });
  },

  async unsavePolicy(policyId) {
    await delay(80);
    setSavedIds(getSavedIds().filter((id) => id !== policyId));
    return makeResponse({ message: 'Policy removed from saved', saved: false });
  },

  async getSavedPolicies() {
    await delay(100);
    const ids = getSavedIds();
    return makeResponse(MOCK_POLICIES.filter((p) => ids.includes(p.id)));
  },
};

const demoAiAPI = {
  async getRecommendations(user_requirements, category = null) {
    await delay(350);

    const selectedCategory = category || user_requirements?.category || 'health';
    const topPolicies = MOCK_POLICIES.filter((p) => p.category === selectedCategory).slice(0, 2);
    const budget = user_requirements?.budget ? `Budget around Rs ${Number(user_requirements.budget).toLocaleString('en-IN')}.` : 'No strict budget provided.';
    const coverage = user_requirements?.coverage_needed
      ? `Coverage target near Rs ${Number(user_requirements.coverage_needed).toLocaleString('en-IN')}.`
      : 'Coverage target is flexible.';
    const priority = user_requirements?.priority ? `Priority: ${user_requirements.priority}.` : 'Balanced recommendation strategy applied.';

    const recommendationText = [
      `Top demo recommendations for ${selectedCategory} insurance:`,
      ...topPolicies.map((p, i) => `${i + 1}. ${p.name} by ${p.provider} | Coverage Rs ${p.coverage_amount.toLocaleString('en-IN')} | Premium Rs ${p.premium_annual.toLocaleString('en-IN')}/year`),
      budget,
      coverage,
      priority,
      'This is demo AI output generated locally for frontend testing.',
    ].join('\n');

    return makeResponse({
      report_id: `demo-report-${Date.now()}`,
      recommendations: recommendationText,
      reasoning: 'Demo scoring uses category match, premium affordability, and provider rating.',
      total_policies_analyzed: MOCK_POLICIES.length,
    });
  },
};

const demoComparisonsAPI = {
  async createComparison(policy_ids, comparison_name) {
    await delay(80);
    const comparisons = readJSON(MOCK_COMPARISONS_KEY, []);
    const comparison = {
      id: `cmp-${Date.now()}`,
      comparison_name,
      policy_ids,
      created_at: new Date().toISOString(),
    };
    comparisons.push(comparison);
    writeJSON(MOCK_COMPARISONS_KEY, comparisons);
    return makeResponse({ id: comparison.id, message: 'Comparison saved successfully' });
  },

  async getComparisons() {
    await delay(80);
    return makeResponse(readJSON(MOCK_COMPARISONS_KEY, []));
  },

  async getComparison(comparisonId) {
    await delay(80);
    const comparisons = readJSON(MOCK_COMPARISONS_KEY, []);
    const comparison = comparisons.find((c) => c.id === comparisonId);
    if (!comparison) {
      return Promise.reject({ response: { status: 404, data: { detail: 'Comparison not found' } } });
    }
    return makeResponse(comparison);
  },
};

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = String(error?.config?.url || '');
    const isAuthLoginOrRegister = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (error.response?.status === 401 && !isAuthLoginOrRegister) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

const liveAuthAPI = {
  register: (email, password, full_name) => apiClient.post('/auth/register', { email, password, full_name }),
  login: (email, password) => apiClient.post('/auth/login', { email, password }),
  getMe: () => apiClient.get('/auth/me'),
};

const liveProfileAPI = {
  getProfile: () => apiClient.get('/profile'),
  updateProfile: (profileData) => apiClient.put('/auth/profile', profileData),
  updatePreferences: (preferencesData) => apiClient.put('/profile/preferences', preferencesData),
};

const liveDashboardAPI = {
  getSummary: () => apiClient.get('/dashboard/summary'),
};

const livePoliciesAPI = {
  getPolicies: (params = {}) => {
    const { category, min_coverage, max_premium } = params;
    const queryParams = new URLSearchParams();
    if (category) queryParams.append('category', category);
    if (min_coverage) queryParams.append('min_coverage', min_coverage);
    if (max_premium) queryParams.append('max_premium', max_premium);

    return apiClient.get(`/policies${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
  },
  getPolicy: (policyId) => apiClient.get(`/policies/${policyId}`),
};

const liveSavedPoliciesAPI = {
  savePolicy: (policyId) => apiClient.post(`/policies/save/${policyId}`),
  unsavePolicy: (policyId) => apiClient.delete(`/policies/save/${policyId}`),
  getSavedPolicies: () => apiClient.get('/policies/saved'),
};

const liveAiAPI = {
  getRecommendations: (user_requirements, category = null) => apiClient.post('/recommendations/generate', { user_requirements, category }),
  getHistory: () => apiClient.get('/recommendations'),
};

const liveComparisonsAPI = {
  createComparison: (policy_ids, comparison_name) => apiClient.post('/compare', { policy_ids, comparison_name }),
  getComparisons: () => apiClient.get('/compare/history'),
  getComparison: (comparisonId) => apiClient.get(`/comparisons/${comparisonId}`),
};

export const authAPI = USE_DEMO_MODE ? demoAuthAPI : liveAuthAPI;
export const profileAPI = USE_DEMO_MODE ? demoProfileAPI : liveProfileAPI;
export const dashboardAPI = USE_DEMO_MODE ? { getSummary: () => makeResponse({}) } : liveDashboardAPI;
export const policiesAPI = USE_DEMO_MODE ? demoPoliciesAPI : livePoliciesAPI;
export const savedPoliciesAPI = USE_DEMO_MODE ? demoSavedPoliciesAPI : liveSavedPoliciesAPI;
export const aiAPI = USE_DEMO_MODE ? demoAiAPI : liveAiAPI;
export const comparisonsAPI = USE_DEMO_MODE ? demoComparisonsAPI : liveComparisonsAPI;

export default apiClient;
