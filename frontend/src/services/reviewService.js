import api from './api';

export const reviewService = {
  createReview: async (data) => (await api.post('/reviews', data)).data,
  getProviderReviews: async (providerId) => (await api.get(`/reviews/provider/${providerId}`)).data,
  getMyReviews: async () => (await api.get('/reviews/my-reviews')).data,
};
