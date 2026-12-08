import { PROVIDERS, SERVICES } from '../data/mockCatalog';

export const providerService = {
  registerProvider: async (formData) => ({
    success: true,
    user: { _id: `u-${Date.now()}`, name: formData.name, email: formData.email, role: 'provider' },
    provider: { _id: `prov-${Date.now()}`, ...formData },
  }),
  getProviders: async (params = {}) => {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 12);
    const total = PROVIDERS.length;
    const start = (page - 1) * limit;
    const providers = PROVIDERS.slice(start, start + limit);

    return {
      success: true,
      count: providers.length,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      providers,
    };
  },
  getNearbyProviders: async () => ({ success: true, count: PROVIDERS.length, providers: PROVIDERS }),
  getProviderById: async (id) => {
    const provider = PROVIDERS.find((p) => p._id === id) || PROVIDERS[0];
    const services = SERVICES.filter((s) => s.provider?._id === provider._id);
    return { success: true, provider, services, reviews: [] };
  },
  updateProfile: async (data) => ({ success: true, provider: data }),
  updateAvailability: async (data) => ({ success: true, availability: data }),
};
