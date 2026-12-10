import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { normalizeDoc, getUserDocByUid } from './firestoreHelpers';

export const chatService = {
  getBookingConversations: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    const [asCust, asProv, msgSnap] = await Promise.all([
      getDocs(query(collection(db, 'bookings'), where('customerId', '==', uid))),
      getDocs(query(collection(db, 'bookings'), where('providerId', '==', uid))),
      getDocs(query(collection(db, 'messages'), where('channelType', '==', 'booking'))),
    ]);

    const bookingMap = new Map();
    [...asCust.docs, ...asProv.docs].forEach((d) => bookingMap.set(d.id, normalizeDoc(d)));
    const allMsgs = msgSnap.docs.map(normalizeDoc);

    const conversations = await Promise.all(
      Array.from(bookingMap.values()).map(async (b) => {
        const peerId = b.customerId === uid ? b.providerUserId || b.providerId : b.customerId;
        const [peerDoc, srvSnap, provSnap] = await Promise.all([
          peerId ? getUserDocByUid(peerId) : Promise.resolve(null),
          b.serviceId ? getDoc(doc(db, 'services', b.serviceId)) : Promise.resolve(null),
          b.providerId ? getDoc(doc(db, 'providers', b.providerId)) : Promise.resolve(null),
        ]);
        const prov = normalizeDoc(provSnap);
        const bMsgs = allMsgs
          .filter((m) => m.bookingId === b._id)
          .sort((a, bMsg) => new Date(bMsg.createdAt || 0) - new Date(a.createdAt || 0));
        const unreadCount = bMsgs.filter((m) => m.receiverId === uid && !m.isRead).length;

        return {
          conversationId: `booking:${b._id}`,
          booking: {
            ...b,
            service: normalizeDoc(srvSnap),
            provider: prov,
          },
          peer: {
            _id: peerId,
            name: peerDoc?.name || prov?.name || 'User',
            displayName: b.customerId === uid ? prov?.businessName || peerDoc?.name : peerDoc?.name,
            role: b.customerId === uid ? 'provider' : 'customer',
          },
          lastMessage: bMsgs[0] || null,
          unreadCount,
        };
      })
    );

    return conversations.sort(
      (a, b) =>
        new Date(b.lastMessage?.createdAt || b.booking.createdAt || 0) -
        new Date(a.lastMessage?.createdAt || a.booking.createdAt || 0)
    );
  },

  getSupportContacts: async () => {
    const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'admin')));
    return snap.docs.map(normalizeDoc).filter((u) => !u.isDeleted && u.isActive !== false);
  },

  getMessagesByBooking: async (bookingId) => {
    const uid = auth.currentUser?.uid;
    const bSnap = await getDoc(doc(db, 'bookings', bookingId));
    const booking = normalizeDoc(bSnap);
    if (!booking) throw new Error('Booking not found');
    if (booking.customerId !== uid && booking.providerId !== uid && booking.providerUserId !== uid) {
      throw new Error('Unauthorized to access this booking chat');
    }

    const q = query(collection(db, 'messages'), where('bookingId', '==', bookingId));
    const snap = await getDocs(q);
    const messages = snap.docs
      .map(normalizeDoc)
      .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

    const batch = writeBatch(db);
    let dirty = false;
    snap.docs.forEach((d) => {
      const m = d.data();
      if (m.receiverId === uid && !m.isRead) {
        batch.update(d.ref, { isRead: true });
        dirty = true;
      }
    });
    if (dirty) await batch.commit().catch(() => {});

    const peerId =
      booking.customerId === uid ? booking.providerUserId || booking.providerId : booking.customerId;
    const [peer, srvSnap, provSnap] = await Promise.all([
      peerId ? getUserDocByUid(peerId) : Promise.resolve(null),
      booking.serviceId ? getDoc(doc(db, 'services', booking.serviceId)) : Promise.resolve(null),
      booking.providerId ? getDoc(doc(db, 'providers', booking.providerId)) : Promise.resolve(null),
    ]);

    return {
      booking: {
        ...booking,
        service: normalizeDoc(srvSnap),
        provider: normalizeDoc(provSnap),
      },
      peer: peer || { _id: peerId, name: 'Participant', role: 'user' },
      messages,
    };
  },

  subscribeToBookingMessages: (bookingId, callback) => {
    const q = query(collection(db, 'messages'), where('bookingId', '==', bookingId));
    return onSnapshot(q, (snap) => {
      const messages = snap.docs
        .map(normalizeDoc)
        .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
      callback(messages);
    });
  },

  sendBookingMessage: async ({ bookingId, receiverId, content, messageType = 'text' }) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    const data = {
      bookingId,
      channelType: 'booking',
      senderId: uid,
      sender: { _id: uid },
      receiverId,
      content: String(content || '').trim(),
      messageType,
      isRead: false,
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'messages'), data);
    if (receiverId) {
      await addDoc(collection(db, 'notifications'), {
        userId: receiverId,
        title: 'New Booking Message',
        message: String(content || '').slice(0, 80) || 'New message received',
        type: 'message',
        link: `/chat?bookingId=${bookingId}`,
        isRead: false,
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
    const created = await getDoc(ref);
    return normalizeDoc(created);
  },

  getSupportMessages: async (peerId) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    const snap = await getDocs(
      query(collection(db, 'messages'), where('channelType', '==', 'support'))
    );
    return snap.docs
      .map(normalizeDoc)
      .filter(
        (m) =>
          (m.senderId === uid && m.receiverId === peerId) ||
          (m.senderId === peerId && m.receiverId === uid)
      )
      .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
  },

  sendSupportMessage: async ({ receiverId, content }) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    const data = {
      channelType: 'support',
      senderId: uid,
      sender: { _id: uid },
      receiverId,
      content: String(content || '').trim(),
      messageType: 'text',
      isRead: false,
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'messages'), data);
    const created = await getDoc(ref);
    return normalizeDoc(created);
  },
};
