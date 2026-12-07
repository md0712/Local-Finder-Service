import api from './api';

export const authService = {
  register: async (data) => (await api.post('/auth/register', data)).data,
  login: async (data) => (await api.post('/auth/login', data)).data,
  logout: async () => (await api.post('/auth/logout')).data,
  getMe: async () => (await api.get('/auth/me')).data,
  forgotPassword: async (email) => (await api.post('/auth/forgot-password', { email })).data,
  resetPassword: async (token, password) =>
    (await api.post(`/auth/reset-password/${token}`, { password })).data,
};
