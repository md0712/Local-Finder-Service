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
import { normalizeDoc } from './firestoreHelpers';

export const paymentService = {
  createOrder: async (bookingId) => {
    const bookingSnap = await getDoc(doc(db, 'bookings', bookingId));
    const booking = normalizeDoc(bookingSnap);
    if (!booking) throw new Error('Booking not found');
    const orderId = `order_${bookingId.slice(0, 8)}_${Date.now()}`;
    return {
      success: true,
      isDevFallback: true,
      order: {
        id: orderId,
        amount: Math.round(Number(booking.totalAmount || 0) * 100),
        currency: 'INR',
      },
    };
  },

  verifyPayment: async ({ bookingId, razorpayOrderId, razorpayPaymentId }) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');

    const resolvedBookingId =
      bookingId || (razorpayOrderId ? razorpayOrderId.split('_')[1] : '');
    let booking = null;
    if (resolvedBookingId) {
      const bSnap = await getDoc(doc(db, 'bookings', resolvedBookingId));
      booking = normalizeDoc(bSnap);
    }

    const paymentData = {
      bookingId: booking?._id || bookingId || '',
      customerId: uid,
      providerId: booking?.providerId || '',
      amount: Number(booking?.totalAmount || 0),
      currency: 'INR',
      paymentMethod: 'online',
      razorpayOrderId: razorpayOrderId || '',
      razorpayPaymentId: razorpayPaymentId || `pay_${Date.now()}`,
      status: 'paid',
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'payments'), paymentData);

    if (booking?._id) {
      await updateDoc(doc(db, 'bookings', booking._id), {
        paymentStatus: 'paid',
        status: booking.status === 'Pending' ? 'Confirmed' : booking.status,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    const created = await getDoc(ref);
    return { success: true, payment: normalizeDoc(created) };
  },

  getHistory: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return { success: true, payments: [] };
    const [asCust, asProv] = await Promise.all([
      getDocs(query(collection(db, 'payments'), where('customerId', '==', uid))),
      getDocs(query(collection(db, 'payments'), where('providerId', '==', uid))),
    ]);
    const map = new Map();
    [...asCust.docs, ...asProv.docs].forEach((d) => map.set(d.id, normalizeDoc(d)));
    const payments = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
    return { success: true, payments };
  },
};
