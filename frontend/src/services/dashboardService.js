import apiClient from '@/services/api';

export const dashboardService = {
  getSummary() {
    return apiClient.get('/dashboard/summary');
  },
};

export default dashboardService;
