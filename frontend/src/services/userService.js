import api from './api';

export const userService = {
  getProfile: async () => (await api.get('/users/profile')).data,
  updateProfile: async (data) => (await api.put('/users/profile', data)).data,
  deleteAccount: async () => (await api.delete('/users/account')).data,
  getFavorites: async () => (await api.get('/users/favorites')).data,
  toggleFavorite: async (providerId) => (await api.post(`/users/favorites/${providerId}`)).data,
};
