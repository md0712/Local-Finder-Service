import api from './api';
import { PROVIDERS, SERVICES } from '../data/mockCatalog';

export const providerService = {
  registerProvider: async (formData) => (await api.post('/providers/register', formData)).data,
  getProviders: async (params = {}) => {
    try {
      return (await api.get('/providers', { params })).data;
    } catch {
      return { success: true, count: PROVIDERS.length, total: PROVIDERS.length, page: 1, pages: 1, providers: PROVIDERS };
    }
  },
  getNearbyProviders: async (params) => (await api.get('/providers/nearby', { params })).data,
  getProviderById: async (id) => {
    try {
      return (await api.get(`/providers/${id}`)).data;
    } catch {
      const provider = PROVIDERS.find((p) => p._id === id) || PROVIDERS[0];
      return { success: true, provider, services: SERVICES.filter((s) => s.provider?._id === provider._id), reviews: [] };
    }
  },
  updateProfile: async (data) => (await api.put('/providers/profile', data)).data,
  updateAvailability: async (data) => (await api.put('/providers/availability', data)).data,
};
