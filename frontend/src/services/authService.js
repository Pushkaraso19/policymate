import { authAPI } from '@/services/api';

const normalizeString = (value) => (typeof value === 'string' ? value.trim() : '');

export const authService = {
  async login(email, password) {
    const safeEmail = normalizeString(email);
    const safePassword = normalizeString(password);
    return authAPI.login(safeEmail, safePassword);
  },

  async register({ full_name, email, password }) {
    const safeName = normalizeString(full_name);
    const safeEmail = normalizeString(email);
    const safePassword = normalizeString(password);
    return authAPI.register(safeEmail, safePassword, safeName);
  },

  async getMe() {
    return authAPI.getMe();
  },
};

export default authService;
