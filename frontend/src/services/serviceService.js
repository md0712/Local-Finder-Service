import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { normalizeDoc, calculateDistanceKm } from './firestoreHelpers';
import { categoryService } from './categoryService';

export const serviceService = {
  getCategories: async (opts) => categoryService.getCategories(opts),

  getServices: async (params = {}) => {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      minRating,
      lat,
      lng,
      radius = 25,
      sort = 'rating',
      page = 1,
      limit = 12,
    } = params;

    const [srvSnap, provSnap, catSnap] = await Promise.all([
      getDocs(collection(db, 'services')),
      getDocs(collection(db, 'providers')),
      getDocs(collection(db, 'categories')),
    ]);

    const provMap = Object.fromEntries(provSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const catMap = Object.fromEntries(catSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const userCoords = lat && lng ? [Number(lng), Number(lat)] : null;

    let services = srvSnap.docs
      .map(normalizeDoc)
      .filter((s) => s.isActive !== false && s.status !== 'inactive')
      .map((s) => {
        const provider = provMap[s.providerId] || s.provider || null;
        const categoryObj = catMap[s.categoryId] || s.category || null;
        const distanceKm =
          userCoords && provider?.location?.coordinates
            ? calculateDistanceKm(userCoords, provider.location.coordinates)
            : null;
        return {
          ...s,
          title: s.title || s.name,
          name: s.name || s.title,
          provider,
          category: categoryObj,
          distanceKm,
        };
      });

    if (category) {
      services = services.filter((s) => s.categoryId === category || s.category?._id === category);
    }
    if (search) {
      const q = String(search).toLowerCase();
      services = services.filter(
        (s) =>
          s.title?.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q) ||
          s.provider?.businessName?.toLowerCase().includes(q) ||
          s.category?.name?.toLowerCase().includes(q)
      );
    }
    if (minPrice !== undefined && minPrice !== '') {
      services = services.filter((s) => Number(s.price || 0) >= Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      services = services.filter((s) => Number(s.price || 0) <= Number(maxPrice));
    }
    if (minRating) {
      services = services.filter((s) => Number(s.rating || 0) >= Number(minRating));
    }
    if (userCoords && radius) {
      services = services.filter((s) => s.distanceKm === null || s.distanceKm <= Number(radius));
    }

    if (sort === 'price_asc') {
      services.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sort === 'price_desc') {
      services.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sort === 'distance') {
      services.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    } else {
      services.sort(
        (a, b) =>
          (b.rating || 0) - (a.rating || 0) ||
          (b.numReviews || 0) - (a.numReviews || 0)
      );
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 12));
    const total = services.length;
    const paginated = services.slice((safePage - 1) * safeLimit, safePage * safeLimit);

    return {
      success: true,
      count: paginated.length,
      total,
      page: safePage,
      pages: Math.max(1, Math.ceil(total / safeLimit)),
      services: paginated,
    };
  },

  getMyServices: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return { success: true, services: [] };
    const [srvSnap, catSnap] = await Promise.all([
      getDocs(query(collection(db, 'services'), where('providerId', '==', uid))),
      getDocs(collection(db, 'categories')),
    ]);
    const catMap = Object.fromEntries(catSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const services = srvSnap.docs.map(normalizeDoc).map((s) => ({
      ...s,
      title: s.title || s.name,
      category: catMap[s.categoryId] || s.category,
    }));
    return { success: true, services };
  },

  getServiceById: async (id) => {
    const snap = await getDoc(doc(db, 'services', id));
    const raw = normalizeDoc(snap);
    if (!raw) throw new Error('Service not found');

    const [provSnap, catSnap, revSnap] = await Promise.all([
      raw.providerId ? getDoc(doc(db, 'providers', raw.providerId)) : Promise.resolve(null),
      raw.categoryId ? getDoc(doc(db, 'categories', raw.categoryId)) : Promise.resolve(null),
      getDocs(query(collection(db, 'reviews'), where('serviceId', '==', id))),
    ]);

    const service = {
      ...raw,
      title: raw.title || raw.name,
      provider: normalizeDoc(provSnap) || raw.provider || null,
      category: normalizeDoc(catSnap) || raw.category || null,
    };
    const reviews = revSnap.docs.map(normalizeDoc).filter((r) => r.isVisible !== false);
    return { success: true, service, reviews };
  },

  createService: async (payload) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    const title = String(payload.title || payload.name || '').trim();
    const data = {
      providerId: uid,
      categoryId: payload.categoryId || payload.category || '',
      title,
      name: title,
      description: payload.description || '',
      price: Number(payload.price || 0),
      durationMinutes: Number(payload.durationMinutes || 60),
      image: payload.image || '',
      images: payload.images || (payload.image ? [payload.image] : []),
      status: 'active',
      isActive: true,
      rating: 0,
      numReviews: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'services'), data);
    const created = await getDoc(ref);
    return { success: true, service: normalizeDoc(created) };
  },

  updateService: async (id, payload) => {
    const updates = { ...payload, updatedAt: serverTimestamp() };
    if (payload.title || payload.name) {
      const title = payload.title || payload.name;
      updates.title = title;
      updates.name = title;
    }
    await updateDoc(doc(db, 'services', id), updates);
    const snap = await getDoc(doc(db, 'services', id));
    return { success: true, service: normalizeDoc(snap) };
  },

  deleteService: async (id) => {
    await deleteDoc(doc(db, 'services', id));
    return { success: true };
  },
};
