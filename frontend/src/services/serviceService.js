import api from './api';

export const serviceService = {
  getServices: async (params) => (await api.get('/services', { params })).data,
  getMyServices: async () => (await api.get('/services/my-services')).data,
  getServiceById: async (id) => (await api.get(`/services/${id}`)).data,
  createService: async (data) => (await api.post('/services', data)).data,
  updateService: async (id, data) => (await api.put(`/services/${id}`, data)).data,
  deleteService: async (id) => (await api.delete(`/services/${id}`)).data,
  getCategories: async () => (await api.get('/categories')).data,
};
