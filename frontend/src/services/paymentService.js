import api from './api';

export const paymentService = {
  createOrder: async (bookingId) => (await api.post('/payments/create-order', { bookingId })).data,
  verifyPayment: async (data) => (await api.post('/payments/verify', data)).data,
  getHistory: async () => (await api.get('/payments/history')).data,
};
