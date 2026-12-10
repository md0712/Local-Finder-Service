import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { normalizeDoc, getUserDocByUid } from './firestoreHelpers';

export const reviewService = {
  createReview: async ({ bookingId, rating, comment }) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Please sign in to submit a review');

    const bookingSnap = await getDoc(doc(db, 'bookings', bookingId));
    const booking = normalizeDoc(bookingSnap);
    if (!booking) throw new Error('Booking not found');

    const reviewData = {
      bookingId,
      customerId: uid,
      providerId: booking.providerId || '',
      serviceId: booking.serviceId || '',
      rating: Number(rating),
      comment: String(comment || '').trim(),
      isVisible: true,
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'reviews'), reviewData);

    if (booking.providerId) {
      const provRevsSnap = await getDocs(
        query(collection(db, 'reviews'), where('providerId', '==', booking.providerId))
      );
      const visible = provRevsSnap.docs.map(normalizeDoc).filter((r) => r.isVisible !== false);
      const avg = visible.length
        ? Number((visible.reduce((s, r) => s + Number(r.rating || 0), 0) / visible.length).toFixed(1))
        : 0;
      await updateDoc(doc(db, 'providers', booking.providerId), {
        rating: avg,
        numReviews: visible.length,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    if (booking.serviceId) {
      const srvRevsSnap = await getDocs(
        query(collection(db, 'reviews'), where('serviceId', '==', booking.serviceId))
      );
      const visible = srvRevsSnap.docs.map(normalizeDoc).filter((r) => r.isVisible !== false);
      const avg = visible.length
        ? Number((visible.reduce((s, r) => s + Number(r.rating || 0), 0) / visible.length).toFixed(1))
        : 0;
      await updateDoc(doc(db, 'services', booking.serviceId), {
        rating: avg,
        numReviews: visible.length,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    const created = await getDoc(ref);
    return { success: true, review: normalizeDoc(created) };
  },

  getProviderReviews: async (providerId) => {
    const snap = await getDocs(
      query(collection(db, 'reviews'), where('providerId', '==', providerId))
    );
    const list = snap.docs.map(normalizeDoc).filter((r) => r.isVisible !== false);
    const reviews = await Promise.all(
      list.map(async (r) => ({
        ...r,
        customer: r.customerId ? await getUserDocByUid(r.customerId) : null,
      }))
    );
    return { success: true, reviews };
  },

  getMyReviews: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return { success: true, reviews: [] };
    const [asCust, asProv] = await Promise.all([
      getDocs(query(collection(db, 'reviews'), where('customerId', '==', uid))),
      getDocs(query(collection(db, 'reviews'), where('providerId', '==', uid))),
    ]);
    const map = new Map();
    [...asCust.docs, ...asProv.docs].forEach((d) => map.set(d.id, normalizeDoc(d)));
    const reviews = await Promise.all(
      Array.from(map.values()).map(async (r) => ({
        ...r,
        customer: r.customerId ? await getUserDocByUid(r.customerId) : null,
      }))
    );
    return { success: true, reviews };
  },
};
