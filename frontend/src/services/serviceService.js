import { CATEGORIES, SERVICES } from '../data/mockCatalog';

export const serviceService = {
  getServices: async (params = {}) => {
    let list = [...SERVICES];

    if (params.category) {
      list = list.filter((s) => s.category?._id === params.category);
    }
    if (params.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.category?.name.toLowerCase().includes(q) ||
          s.provider?.businessName.toLowerCase().includes(q)
      );
    }
    if (params.maxPrice) {
      list = list.filter((s) => s.price <= Number(params.maxPrice));
    }
    if (params.minRating) {
      list = list.filter((s) => (s.rating || 0) >= Number(params.minRating));
    }
    if (params.sort === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (params.sort === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (params.sort === 'distance') {
      list.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    } else {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 12);
    const total = list.length;
    const start = (page - 1) * limit;
    const services = list.slice(start, start + limit);

    return {
      success: true,
      count: services.length,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      services,
    };
  },
  getMyServices: async () => ({ success: true, services: [] }),
  getServiceById: async (id) => {
    const service = SERVICES.find((s) => s._id === id) || SERVICES[0];
    return { success: true, service, reviews: [] };
  },
  createService: async (data) => ({ success: true, service: { _id: `srv-${Date.now()}`, ...data } }),
  updateService: async (id, data) => ({ success: true, service: { _id: id, ...data } }),
  deleteService: async () => ({ success: true }),
  getCategories: async () => ({ success: true, categories: CATEGORIES }),
};
