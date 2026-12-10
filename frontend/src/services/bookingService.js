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

const hydrateBooking = async (b) => {
  if (!b) return null;
  const [custDoc, provSnap, srvSnap] = await Promise.all([
    b.customerId ? getUserDocByUid(b.customerId) : Promise.resolve(null),
    b.providerId ? getDoc(doc(db, 'providers', b.providerId)) : Promise.resolve(null),
    b.serviceId ? getDoc(doc(db, 'services', b.serviceId)) : Promise.resolve(null),
  ]);
  const prov = normalizeDoc(provSnap);
  return {
    ...b,
    customer: custDoc || b.customer || null,
    provider: prov
      ? { ...prov, user: { _id: prov.userId || prov._id, name: prov.name, phone: prov.phone } }
      : b.provider || null,
    service: normalizeDoc(srvSnap) || b.service || null,
  };
};

export const bookingService = {
  createBooking: async (payload) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Please sign in to create a booking');

    const [srvSnap, provSnap] = await Promise.all([
      payload.serviceId ? getDoc(doc(db, 'services', payload.serviceId)) : Promise.resolve(null),
      payload.providerId ? getDoc(doc(db, 'providers', payload.providerId)) : Promise.resolve(null),
    ]);
    const srv = normalizeDoc(srvSnap);
    const prov = normalizeDoc(provSnap);
    const bookingCode = `LSF-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const data = {
      bookingCode,
      customerId: uid,
      providerId: payload.providerId || srv?.providerId || '',
      providerUserId: prov?.userId || payload.providerId || srv?.providerId || '',
      serviceId: payload.serviceId || '',
      scheduledDate: payload.scheduledDate || new Date().toISOString(),
      timeSlot: payload.timeSlot || '10:00 AM - 11:00 AM',
      serviceAddress: payload.serviceAddress || {},
      problemDescription: payload.problemDescription || '',
      totalAmount: Number(payload.totalAmount ?? srv?.price ?? 0),
      status: 'Pending',
      paymentStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const ref = await addDoc(collection(db, 'bookings'), data);

    if (data.providerUserId) {
      await addDoc(collection(db, 'notifications'), {
        userId: data.providerUserId,
        title: 'New Booking Request',
        message: `New booking ${bookingCode} received.`,
        type: 'booking',
        link: `/bookings/${ref.id}`,
        isRead: false,
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }

    const created = await getDoc(ref);
    const booking = await hydrateBooking(normalizeDoc(created));
    return { success: true, booking };
  },

  getMyBookings: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return { success: true, bookings: [] };
    const [asCust, asProv] = await Promise.all([
      getDocs(query(collection(db, 'bookings'), where('customerId', '==', uid))),
      getDocs(query(collection(db, 'bookings'), where('providerId', '==', uid))),
    ]);
    const map = new Map();
    [...asCust.docs, ...asProv.docs].forEach((d) => {
      map.set(d.id, normalizeDoc(d));
    });
    const list = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
    const bookings = await Promise.all(list.map(hydrateBooking));
    return { success: true, bookings };
  },

  getBookingById: async (id) => {
    const snap = await getDoc(doc(db, 'bookings', id));
    const raw = normalizeDoc(snap);
    if (!raw) throw new Error('Booking not found');
    const booking = await hydrateBooking(raw);
    return { success: true, booking };
  },

  updateStatus: async (id, { status }) => {
    const bookingRef = doc(db, 'bookings', id);
    await updateDoc(bookingRef, { status, updatedAt: serverTimestamp() });
    const snap = await getDoc(bookingRef);
    const booking = normalizeDoc(snap);

    if (booking?.providerId) {
      const completedSnap = await getDocs(
        query(
          collection(db, 'bookings'),
          where('providerId', '==', booking.providerId),
          where('status', '==', 'Completed')
        )
      );
      await updateDoc(doc(db, 'providers', booking.providerId), {
        completedBookings: completedSnap.size,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    if (booking?.customerId) {
      await addDoc(collection(db, 'notifications'), {
        userId: booking.customerId,
        title: `Booking ${status}`,
        message: `Your booking ${booking.bookingCode || ''} is now ${status}.`,
        type: 'booking',
        link: `/bookings/${id}`,
        isRead: false,
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }

    return { success: true, booking: await hydrateBooking(booking) };
  },

  cancelBooking: async (id, reason = '') => {
    await updateDoc(doc(db, 'bookings', id), {
      status: 'Cancelled',
      cancellationReason: reason,
      updatedAt: serverTimestamp(),
    });
    const snap = await getDoc(doc(db, 'bookings', id));
    return { success: true, booking: await hydrateBooking(normalizeDoc(snap)) };
  },
};
