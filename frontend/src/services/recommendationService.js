import apiClient from '@/services/api';

export const recommendationService = {
  getHistory() {
    return apiClient.get('/recommendations');
  },
  generate(user_requirements, category = null, metadata = null) {
    return apiClient.post('/recommendations/generate', { user_requirements, category, metadata });
  },
  getCompareHistory() {
    return apiClient.get('/compare/history');
  },
  createCompareSession(policy_ids, comparison_name, comparison_data = null) {
    return apiClient.post('/compare', { policy_ids, comparison_name, comparison_data });
  },
  deleteCompareSession(sessionId) {
    return apiClient.delete(`/compare/${sessionId}`);
  },
};

export default recommendationService;
