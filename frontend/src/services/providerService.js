import api from './api';

export const providerService = {
  registerProvider: async (formData) => (await api.post('/providers/register', formData)).data,
  getProviders: async (params) => (await api.get('/providers', { params })).data,
  getNearbyProviders: async (params) => (await api.get('/providers/nearby', { params })).data,
  getProviderById: async (id) => (await api.get(`/providers/${id}`)).data,
  updateProfile: async (data) => (await api.put('/providers/profile', data)).data,
  updateAvailability: async (data) => (await api.put('/providers/availability', data)).data,
};
