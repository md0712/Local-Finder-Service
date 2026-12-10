import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { normalizeDoc, getUserDocByUid } from './firestoreHelpers';

const safeGetUserDoc = async (uid) => {
  if (!uid) return null;
  try {
    return await getUserDocByUid(uid);
  } catch {
    return null;
  }
};

const mergeDocsById = (docsA = [], docsB = []) => {
  const map = new Map();
  [...docsA, ...docsB].forEach((d) => {
    const item = normalizeDoc(d);
    if (item) map.set(item._id, item);
  });
  return Array.from(map.values());
};

const sortAsc = (msgs) =>
  [...msgs].sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

export const chatService = {
  getBookingConversations: async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    const [asCust, asProv, asProvUser, sentSnap, recvSnap] = await Promise.all([
      getDocs(query(collection(db, 'bookings'), where('customerId', '==', uid))),
      getDocs(query(collection(db, 'bookings'), where('providerId', '==', uid))),
      getDocs(query(collection(db, 'bookings'), where('providerUserId', '==', uid))),
      getDocs(
        query(
          collection(db, 'messages'),
          where('channelType', '==', 'booking'),
          where('senderId', '==', uid)
        )
      ),
      getDocs(
        query(
          collection(db, 'messages'),
          where('channelType', '==', 'booking'),
          where('receiverId', '==', uid)
        )
      ),
    ]);

    const bookingMap = new Map();
    [...asCust.docs, ...asProv.docs, ...asProvUser.docs].forEach((d) => {
      const b = normalizeDoc(d);
      if (b) bookingMap.set(b._id, b);
    });
    const allMsgs = mergeDocsById(sentSnap.docs, recvSnap.docs);

    const conversations = await Promise.all(
      Array.from(bookingMap.values()).map(async (b) => {
        const peerId = b.customerId === uid ? b.providerUserId || b.providerId : b.customerId;
        const [peerDoc, srvSnap, provSnap] = await Promise.all([
          safeGetUserDoc(peerId),
          b.serviceId ? getDoc(doc(db, 'services', b.serviceId)).catch(() => null) : Promise.resolve(null),
          b.providerId ? getDoc(doc(db, 'providers', b.providerId)).catch(() => null) : Promise.resolve(null),
        ]);
        const prov = normalizeDoc(provSnap);
        const srv = normalizeDoc(srvSnap);
        const fallbackName =
          b.customerId === uid
            ? prov?.businessName || prov?.name || b.providerName || 'Service Provider'
            : b.customerName || 'Customer';
        const bMsgs = allMsgs
          .filter((m) => m.bookingId === b._id)
          .sort((a, bMsg) => new Date(bMsg.createdAt || 0) - new Date(a.createdAt || 0));
        const unreadCount = bMsgs.filter((m) => m.receiverId === uid && !m.isRead).length;

        return {
          conversationId: `booking:${b._id}`,
          booking: {
            ...b,
            service: srv,
            provider: prov,
          },
          peer: {
            _id: peerId,
            name: peerDoc?.name || fallbackName,
            displayName: b.customerId === uid ? prov?.businessName || peerDoc?.name || fallbackName : peerDoc?.name || fallbackName,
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
    try {
      const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'admin')));
      return snap.docs.map(normalizeDoc).filter((u) => !u.isDeleted && u.isActive !== false);
    } catch {
      return [];
    }
  },

  getMessagesByBooking: async (bookingId) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    const bSnap = await getDoc(doc(db, 'bookings', bookingId));
    const booking = normalizeDoc(bSnap);
    if (!booking) throw new Error('Booking not found');
    if (booking.customerId !== uid && booking.providerId !== uid && booking.providerUserId !== uid) {
      throw new Error('Unauthorized to access this booking chat');
    }

    const [sentSnap, recvSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'messages'),
          where('bookingId', '==', bookingId),
          where('senderId', '==', uid)
        )
      ),
      getDocs(
        query(
          collection(db, 'messages'),
          where('bookingId', '==', bookingId),
          where('receiverId', '==', uid)
        )
      ),
    ]);

    const messages = sortAsc(mergeDocsById(sentSnap.docs, recvSnap.docs));

    const batch = writeBatch(db);
    let dirty = false;
    recvSnap.docs.forEach((d) => {
      const m = d.data();
      if (!m.isRead) {
        batch.update(d.ref, { isRead: true });
        dirty = true;
      }
    });
    if (dirty) await batch.commit().catch(() => {});

    const peerId =
      booking.customerId === uid ? booking.providerUserId || booking.providerId : booking.customerId;
    const [peer, srvSnap, provSnap] = await Promise.all([
      safeGetUserDoc(peerId),
      booking.serviceId ? getDoc(doc(db, 'services', booking.serviceId)).catch(() => null) : Promise.resolve(null),
      booking.providerId ? getDoc(doc(db, 'providers', booking.providerId)).catch(() => null) : Promise.resolve(null),
    ]);
    const prov = normalizeDoc(provSnap);
    const srv = normalizeDoc(srvSnap);
    const fallbackName =
      booking.customerId === uid
        ? prov?.businessName || prov?.name || booking.providerName || 'Service Provider'
        : booking.customerName || 'Customer';

    return {
      booking: {
        ...booking,
        service: srv,
        provider: prov,
      },
      peer: peer || { _id: peerId, name: fallbackName, role: booking.customerId === uid ? 'provider' : 'customer' },
      messages,
    };
  },

  subscribeToBookingMessages: (bookingId, callback) => {
    const uid = auth.currentUser?.uid;
    if (!uid || !bookingId) return () => {};

    let sentDocs = [];
    let recvDocs = [];
    const emit = () => callback(sortAsc(mergeDocsById(sentDocs, recvDocs)));

    const unsubSent = onSnapshot(
      query(
        collection(db, 'messages'),
        where('bookingId', '==', bookingId),
        where('senderId', '==', uid)
      ),
      (snap) => {
        sentDocs = snap.docs;
        emit();
      }
    );

    const unsubRecv = onSnapshot(
      query(
        collection(db, 'messages'),
        where('bookingId', '==', bookingId),
        where('receiverId', '==', uid)
      ),
      (snap) => {
        recvDocs = snap.docs;
        emit();
      }
    );

    return () => {
      unsubSent();
      unsubRecv();
    };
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
      participants: [uid, receiverId].filter(Boolean),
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
    const [sentSnap, recvSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'messages'),
          where('channelType', '==', 'support'),
          where('senderId', '==', uid)
        )
      ),
      getDocs(
        query(
          collection(db, 'messages'),
          where('channelType', '==', 'support'),
          where('receiverId', '==', uid)
        )
      ),
    ]);
    return sortAsc(
      mergeDocsById(sentSnap.docs, recvSnap.docs).filter(
        (m) =>
          (m.senderId === uid && m.receiverId === peerId) ||
          (m.senderId === peerId && m.receiverId === uid)
      )
    );
  },

  sendSupportMessage: async ({ receiverId, content }) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    const data = {
      channelType: 'support',
      senderId: uid,
      sender: { _id: uid },
      receiverId,
      participants: [uid, receiverId].filter(Boolean),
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
