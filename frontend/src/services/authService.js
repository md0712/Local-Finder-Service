import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { getUserDocByUid, getProviderByUserId, normalizeDoc } from './firestoreHelpers';

const mapAuthError = (err) => {
  const code = err?.code || '';
  if (code === 'auth/email-already-in-use') {
    return new Error('An account with this email already exists.');
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return new Error('Invalid email or password.');
  }
  if (code === 'auth/weak-password') {
    return new Error('Password should be at least 6 characters.');
  }
  if (code === 'auth/invalid-email') {
    return new Error('Please enter a valid email address.');
  }
  if (code === 'auth/too-many-requests') {
    return new Error('Too many failed attempts. Please try again later.');
  }
  return err instanceof Error ? err : new Error('Authentication failed.');
};

export const authService = {
  register: async (payload) => {
    const {
      name,
      email,
      phone = '',
      password,
      role = 'customer',
      address = {},
      location,
      categories = [],
      categoryId,
      businessName,
    } = payload;

    const safeRole = role === 'provider' ? 'provider' : 'customer';

    try {
      const cred = await createUserWithEmailAndPassword(auth, String(email).trim(), password);
      const fbUser = cred.user;
      if (name) {
        await updateProfile(fbUser, { displayName: String(name).trim() });
      }

      const userCode = `USR-${fbUser.uid.slice(0, 6).toUpperCase()}`;
      const userDoc = {
        uid: fbUser.uid,
        name: String(name).trim(),
        email: String(email).toLowerCase().trim(),
        phone: String(phone).trim(),
        role: safeRole,
        avatar: '/images/default-avatar.png',
        address: address || {},
        location: location || { type: 'Point', coordinates: [80.2707, 13.0827] },
        userCode,
        accountStatus: 'active',
        isActive: true,
        isDeleted: false,
        favorites: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'users', fbUser.uid), userDoc);

      let providerProfile = null;
      if (safeRole === 'provider') {
        const provCats = Array.isArray(categories) && categories.length > 0
          ? categories
          : categoryId
          ? [categoryId]
          : [];
        const providerRef = doc(db, 'providers', fbUser.uid);
        const providerData = {
          userId: fbUser.uid,
          name: String(name).trim(),
          businessName: businessName || `${String(name).trim()} Services`,
          email: String(email).toLowerCase().trim(),
          phone: String(phone).trim(),
          address: address || {},
          description: '',
          bio: '',
          categoryId: provCats[0] || '',
          categories: provCats,
          skills: [],
          services: [],
          image: '',
          rating: 0,
          numReviews: 0,
          completedBookings: 0,
          experienceYears: 0,
          hourlyRate: 300,
          serviceRadiusKm: 15,
          isAvailable: true,
          status: 'pending',
          verificationStatus: 'pending',
          location: location || { type: 'Point', coordinates: [80.2707, 13.0827] },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(providerRef, providerData);
        providerProfile = { _id: fbUser.uid, ...providerData };
      }

      const token = await fbUser.getIdToken();
      const savedUser = (await getUserDocByUid(fbUser.uid)) || { _id: fbUser.uid, ...userDoc };
      return { success: true, token, user: savedUser, providerProfile };
    } catch (err) {
      throw mapAuthError(err);
    }
  },

  login: async ({ email, password }) => {
    try {
      const cred = await signInWithEmailAndPassword(auth, String(email).trim(), password);
      const fbUser = cred.user;
      let userDoc = await getUserDocByUid(fbUser.uid);

      if (!userDoc) {
        userDoc = {
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
          email: fbUser.email || '',
          phone: '',
          role: 'customer',
          accountStatus: 'active',
          isActive: true,
          isDeleted: false,
          userCode: `USR-${fbUser.uid.slice(0, 6).toUpperCase()}`,
          createdAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'users', fbUser.uid), userDoc);
        userDoc = await getUserDocByUid(fbUser.uid);
      }

      if (userDoc.isDeleted) {
        await signOut(auth);
        throw new Error('This account no longer exists.');
      }

      const status = userDoc.accountStatus || (userDoc.isActive === false ? 'suspended' : 'active');
      if (status !== 'active') {
        await signOut(auth);
        throw new Error(
          status === 'inactive'
            ? 'Your account is inactive. Please contact admin.'
            : 'Your account has been suspended. Please contact admin.'
        );
      }

      await updateDoc(doc(db, 'users', fbUser.uid), {
        lastLoginAt: serverTimestamp(),
      }).catch(() => {});

      const token = await fbUser.getIdToken();
      const providerProfile =
        userDoc.role === 'provider' ? await getProviderByUserId(fbUser.uid) : null;

      return { success: true, token, user: userDoc, providerProfile };
    } catch (err) {
      throw mapAuthError(err);
    }
  },

  logout: async () => {
    await signOut(auth);
    return { success: true };
  },

  getMe: async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error('Not authenticated');
    const snap = await getDoc(doc(db, 'users', fbUser.uid));
    const user = normalizeDoc(snap);
    if (!user) throw new Error('User profile not found');
    const providerProfile = user.role === 'provider' ? await getProviderByUserId(fbUser.uid) : null;
    return { success: true, user, providerProfile };
  },

  forgotPassword: async (email) => {
    try {
      await sendPasswordResetEmail(auth, String(email).trim());
      return { success: true, message: 'Password reset email sent. Check your inbox.' };
    } catch (err) {
      throw mapAuthError(err);
    }
  },

  onAuthChange: (callback) => onAuthStateChanged(auth, callback),
};
