import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { normalizeDoc, calculateDistanceKm, getUserDocByUid } from './firestoreHelpers';
import { authService } from './authService';

const hydrateProvider = async (prov, catMap = {}) => {
  if (!prov) return null;
  const userDoc = prov.user || (prov.userId ? await getUserDocByUid(prov.userId) : null);
  const catIds = Array.isArray(prov.categories)
    ? prov.categories.map((c) => (typeof c === 'string' ? c : c?._id)).filter(Boolean)
    : prov.categoryId
    ? [prov.categoryId]
    : [];
  const populatedCats = catIds.map((cid) => catMap[cid] || { _id: cid, name: cid });

  return {
    ...prov,
    user: userDoc || { name: prov.name || prov.businessName, email: prov.email, phone: prov.phone },
    categories: populatedCats,
    verificationStatus: prov.verificationStatus || prov.status || 'approved',
  };
};

export const providerService = {
  registerProvider: async (payload) => authService.register({ ...payload, role: 'provider' }),

  getProviders: async (params = {}) => {
    const { page = 1, limit = 12, search, category, sort = 'rating' } = params;

    const [provSnap, catSnap] = await Promise.all([
      getDocs(collection(db, 'providers')),
      getDocs(collection(db, 'categories')),
    ]);

    const catMap = Object.fromEntries(
      catSnap.docs.map((d) => {
        const c = normalizeDoc(d);
        return [c._id, c];
      })
    );

    let list = provSnap.docs
      .map(normalizeDoc)
      .filter((p) => (p.verificationStatus || p.status) === 'approved');

    if (category) {
      list = list.filter(
        (p) => p.categoryId === category || (Array.isArray(p.categories) && p.categories.includes(category))
      );
    }

    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (p) =>
          p.businessName?.toLowerCase().includes(q) ||
          p.name?.toLowerCase().includes(q) ||
          p.skills?.some((s) => s.toLowerCase().includes(q))
      );
    }

    if (sort === 'completedBookings' || sort === 'jobs') {
      list.sort(
        (a, b) =>
          (b.completedBookings || 0) - (a.completedBookings || 0) ||
          (b.rating || 0) - (a.rating || 0)
      );
    } else if (sort === 'experience') {
      list.sort((a, b) => (b.experienceYears || 0) - (a.experienceYears || 0));
    } else {
      list.sort(
        (a, b) =>
          (b.rating || 0) - (a.rating || 0) ||
          (b.completedBookings || 0) - (a.completedBookings || 0)
      );
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 12));
    const total = list.length;
    const paged = list.slice((safePage - 1) * safeLimit, safePage * safeLimit);
    const providers = await Promise.all(paged.map((p) => hydrateProvider(p, catMap)));

    return {
      success: true,
      count: providers.length,
      total,
      page: safePage,
      pages: Math.max(1, Math.ceil(total / safeLimit)),
      providers,
    };
  },

  getNearbyProviders: async ({ lat, lng, radius = 20, category, minRating } = {}) => {
    const res = await providerService.getProviders({ limit: 50, category });
    const userCoords = lat && lng ? [Number(lng), Number(lat)] : null;
    let providers = res.providers;

    if (minRating) {
      providers = providers.filter((p) => (p.rating || 0) >= Number(minRating));
    }

    if (userCoords) {
      providers = providers
        .map((p) => ({
          ...p,
          distanceKm: calculateDistanceKm(userCoords, p.location?.coordinates),
        }))
        .filter((p) => p.distanceKm === null || p.distanceKm <= Number(radius))
        .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    }

    return { success: true, count: providers.length, providers };
  },

  getProviderById: async (id) => {
    const [provSnap, srvSnap, revSnap, catSnap] = await Promise.all([
      getDoc(doc(db, 'providers', id)),
      getDocs(query(collection(db, 'services'), where('providerId', '==', id))),
      getDocs(query(collection(db, 'reviews'), where('providerId', '==', id))),
      getDocs(collection(db, 'categories')),
    ]);

    const rawProv = normalizeDoc(provSnap);
    if (!rawProv) throw new Error('Provider not found');

    const catMap = Object.fromEntries(
      catSnap.docs.map((d) => {
        const c = normalizeDoc(d);
        return [c._id, c];
      })
    );

    const provider = await hydrateProvider(rawProv, catMap);
    const services = srvSnap.docs
      .map(normalizeDoc)
      .filter((s) => s.isActive !== false && s.status !== 'inactive')
      .map((s) => ({ ...s, provider, category: catMap[s.categoryId] || s.category }));
    const reviews = revSnap.docs
      .map(normalizeDoc)
      .filter((r) => r.isVisible !== false)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return { success: true, provider, services, reviews };
  },

  updateProfile: async (data) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    await updateDoc(doc(db, 'providers', uid), {
      ...data,
      updatedAt: serverTimestamp(),
    });
    const updated = await getDoc(doc(db, 'providers', uid));
    return { success: true, provider: normalizeDoc(updated) };
  },

  updateAvailability: async ({ isAvailable }) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    await updateDoc(doc(db, 'providers', uid), {
      isAvailable: Boolean(isAvailable),
      updatedAt: serverTimestamp(),
    });
    const updated = await getDoc(doc(db, 'providers', uid));
    return { success: true, provider: normalizeDoc(updated) };
  },
};
