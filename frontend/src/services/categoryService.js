import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '../firebase';
import { normalizeDoc } from './firestoreHelpers';

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const categoryService = {
  getCategories: async ({ includeInactive = false } = {}) => {
    const q = query(collection(db, 'categories'), orderBy('name', 'asc'));
    const snap = await getDocs(q);
    let categories = snap.docs.map(normalizeDoc).filter(Boolean);
    if (!includeInactive) {
      categories = categories.filter((c) => c.isActive !== false && c.status !== 'inactive');
    }
    return { success: true, categories };
  },

  getCategoryById: async (id) => {
    const snap = await getDoc(doc(db, 'categories', id));
    const category = normalizeDoc(snap);
    if (!category) throw new Error('Category not found');
    return { success: true, category };
  },

  createCategory: async (payload) => {
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('Category name is required');
    const data = {
      name,
      slug: payload.slug || slugify(name),
      icon: payload.icon || 'Wrench',
      image: payload.image || '',
      description: payload.description || '',
      status: payload.status || 'active',
      isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'categories'), data);
    const created = await getDoc(ref);
    return { success: true, category: normalizeDoc(created) };
  },

  updateCategory: async (id, payload) => {
    const updates = { ...payload, updatedAt: serverTimestamp() };
    if (payload.name) {
      updates.slug = payload.slug || slugify(payload.name);
    }
    if (payload.isActive !== undefined) {
      updates.status = payload.isActive ? 'active' : 'inactive';
    }
    await updateDoc(doc(db, 'categories', id), updates);
    const snap = await getDoc(doc(db, 'categories', id));
    return { success: true, category: normalizeDoc(snap) };
  },

  deleteCategory: async (id) => {
    await deleteDoc(doc(db, 'categories', id));
    return { success: true };
  },
};
