import api from './api';
import { CATEGORIES, SERVICES } from '../data/mockCatalog';

export const serviceService = {
  getServices: async (params = {}) => {
    try {
      return (await api.get('/services', { params })).data;
    } catch {
      return { success: true, count: SERVICES.length, total: SERVICES.length, page: 1, pages: 1, services: SERVICES };
    }
  },
  getMyServices: async () => (await api.get('/services/my-services')).data,
  getServiceById: async (id) => {
    try {
      return (await api.get(`/services/${id}`)).data;
    } catch {
      const service = SERVICES.find((s) => s._id === id) || SERVICES[0];
      return { success: true, service, reviews: [] };
    }
  },
  createService: async (data) => (await api.post('/services', data)).data,
  updateService: async (id, data) => (await api.put(`/services/${id}`, data)).data,
  deleteService: async (id) => (await api.delete(`/services/${id}`)).data,
  getCategories: async () => {
    try {
      return (await api.get('/categories')).data;
    } catch {
      return { success: true, categories: CATEGORIES };
    }
  },
};
