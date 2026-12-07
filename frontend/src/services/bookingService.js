import api from './api';

export const bookingService = {
  createBooking: async (data) => (await api.post('/bookings', data)).data,
  getMyBookings: async (params) => (await api.get('/bookings/my-bookings', { params })).data,
  getBookingById: async (id) => (await api.get(`/bookings/${id}`)).data,
  updateStatus: async (id, data) => (await api.put(`/bookings/${id}/status`, data)).data,
  cancelBooking: async (id, reason) => (await api.put(`/bookings/${id}/cancel`, { reason })).data,
};
