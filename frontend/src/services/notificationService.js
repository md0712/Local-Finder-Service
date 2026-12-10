import {
  collection,
  doc,
  getDocs,
  updateDoc,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { normalizeDoc } from './firestoreHelpers';

export const notificationService = {
  getNotifications: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return { success: true, notifications: [], unreadCount: 0 };
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', uid))
    );
    const notifications = snap.docs
      .map(normalizeDoc)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return { success: true, notifications, unreadCount };
  },

  markAsRead: async (id) => {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
    return { success: true };
  },

  markAllAsRead: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return { success: true };
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', uid), where('isRead', '==', false))
    );
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.update(d.ref, { isRead: true }));
    await batch.commit();
    return { success: true };
  },
};
