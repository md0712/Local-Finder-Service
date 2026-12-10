import {
  Timestamp,
  doc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';

export const toJsDate = (val) => {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val?.toDate === 'function') return val.toDate();
  return new Date(val);
};

export const normalizeDoc = (snap) => {
  if (!snap || !snap.exists()) return null;
  const data = snap.data();
  return {
    _id: snap.id,
    id: snap.id,
    ...data,
    createdAt: data.createdAt ? toJsDate(data.createdAt)?.toISOString() : undefined,
    updatedAt: data.updatedAt ? toJsDate(data.updatedAt)?.toISOString() : undefined,
  };
};

export const calculateDistanceKm = (coords1, coords2) => {
  if (!Array.isArray(coords1) || !Array.isArray(coords2) || coords1.length < 2 || coords2.length < 2) {
    return null;
  }
  const [lng1, lat1] = coords1.map(Number);
  const [lng2, lat2] = coords2.map(Number);
  if ([lng1, lat1, lng2, lat2].some(Number.isNaN)) return null;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
};

export const getUserDocByUid = async (uid) => {
  if (!uid) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  return normalizeDoc(snap);
};

export const getProviderByUserId = async (uid) => {
  if (!uid) return null;
  const q = query(collection(db, 'providers'), where('userId', '==', uid));
  const snaps = await getDocs(q);
  if (snaps.empty) return null;
  return normalizeDoc(snaps.docs[0]);
};

export const serverNow = () => Timestamp.now();
