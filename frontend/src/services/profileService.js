import apiClient from '@/services/api';

export const profileService = {
  getProfile() {
    return apiClient.get('/profile');
  },
  updateProfile(payload) {
    return apiClient.put('/auth/profile', payload);
  },
  updatePreferences(payload) {
    return apiClient.put('/profile/preferences', payload);
  },
};

export default profileService;
