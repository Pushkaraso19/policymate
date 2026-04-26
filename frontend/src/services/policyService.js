import apiClient from '@/services/api';

const withParams = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.append(key, value);
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : '';
};

export const policyService = {
  getCategories() {
    return apiClient.get('/categories');
  },
  getCategoryFormSchema(categorySlug) {
    return apiClient.get(`/categories/${categorySlug}/form-schema`);
  },
  getPolicies(params = {}) {
    return apiClient.get(`/policies${withParams(params)}`);
  },
  getPolicyById(policyId) {
    return apiClient.get(`/policies/${policyId}`);
  },
  getRecommended(limit = 8) {
    return apiClient.get(`/policies/recommended${withParams({ limit })}`);
  },
  getSavedPolicies() {
    return apiClient.get('/policies/saved');
  },
  savePolicy(policyId) {
    return apiClient.post(`/policies/save/${policyId}`);
  },
  unsavePolicy(policyId) {
    return apiClient.delete(`/policies/save/${policyId}`);
  },
  getPolicyHospitals(policyId) {
    return apiClient.get(`/policies/${policyId}/hospitals`);
  },
};

export default policyService;
