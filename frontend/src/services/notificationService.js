import api from './api';

export const notificationService = {
  getNotifications: async () => (await api.get('/notifications')).data,
  markAsRead: async (id) => (await api.put(`/notifications/${id}/read`)).data,
  markAllAsRead: async () => (await api.put('/notifications/read-all')).data,
};
