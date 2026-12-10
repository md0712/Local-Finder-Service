import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase';
import { normalizeDoc } from './firestoreHelpers';

export const userService = {
  getProfile: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    const snap = await getDoc(doc(db, 'users', uid));
    return { success: true, user: normalizeDoc(snap) };
  },

  updateProfile: async (data) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    const safeUpdates = { ...data, updatedAt: serverTimestamp() };
    delete safeUpdates.role;
    delete safeUpdates.adminRole;
    delete safeUpdates.permissions;
    await updateDoc(doc(db, 'users', uid), safeUpdates);
    const snap = await getDoc(doc(db, 'users', uid));
    return { success: true, user: normalizeDoc(snap) };
  },

  deleteAccount: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    await updateDoc(doc(db, 'users', uid), {
      isDeleted: true,
      isActive: false,
      accountStatus: 'inactive',
      deletedAt: serverTimestamp(),
    });
    await signOut(auth);
    return { success: true };
  },

  getFavorites: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return { success: true, favorites: [] };
    const snap = await getDoc(doc(db, 'users', uid));
    const favIds = snap.data()?.favorites || [];
    const providers = await Promise.all(
      favIds.map(async (pid) => {
        const pSnap = await getDoc(doc(db, 'providers', pid));
        return normalizeDoc(pSnap);
      })
    );
    return { success: true, favorites: providers.filter(Boolean) };
  },

  toggleFavorite: async (providerId) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Please sign in to save favorites');
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    const current = snap.data()?.favorites || [];
    const exists = current.includes(providerId);
    const next = exists ? current.filter((id) => id !== providerId) : [...current, providerId];
    await updateDoc(userRef, { favorites: next, updatedAt: serverTimestamp() });
    return {
      success: true,
      isFavorite: !exists,
      message: !exists ? 'Added to favorites' : 'Removed from favorites',
    };
  },
};
