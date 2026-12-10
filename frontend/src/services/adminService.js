import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { normalizeDoc } from './firestoreHelpers';

const logAdminAction = async ({
  action,
  targetUser = null,
  targetProvider = null,
  affectedEntityId = '',
  details = '',
  result = 'success',
}) => {
  const adminId = auth.currentUser?.uid;
  if (!adminId) return;
  await addDoc(collection(db, 'auditLogs'), {
    adminId,
    action,
    targetUser,
    targetProvider,
    affectedEntityId: String(affectedEntityId || targetUser || targetProvider || ''),
    details,
    result,
    createdAt: serverTimestamp(),
  }).catch(() => {});
};

export const adminService = {
  getDashboard: async () => {
    const [usersSnap, provSnap, srvSnap, bookSnap, paySnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'providers')),
      getDocs(collection(db, 'services')),
      getDocs(collection(db, 'bookings')),
      getDocs(collection(db, 'payments')),
    ]);

    const users = usersSnap.docs.map(normalizeDoc).filter((u) => !u.isDeleted);
    const providers = provSnap.docs.map(normalizeDoc);
    const bookings = bookSnap.docs
      .map(normalizeDoc)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const payments = paySnap.docs.map(normalizeDoc).filter((p) => p.status === 'paid');

    const userMap = Object.fromEntries(users.map((u) => [u._id, u]));
    const srvMap = Object.fromEntries(srvSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const provMap = Object.fromEntries(providers.map((p) => [p._id, p]));

    const recentBookings = bookings.slice(0, 5).map((b) => ({
      ...b,
      customer: userMap[b.customerId] || b.customer,
      service: srvMap[b.serviceId] || b.service,
      provider: provMap[b.providerId]
        ? { ...provMap[b.providerId], user: userMap[provMap[b.providerId].userId] }
        : b.provider,
    }));

    return {
      success: true,
      stats: {
        totalCustomers: users.filter((u) => u.role === 'customer').length,
        totalProviders: providers.length,
        pendingProviders: providers.filter((p) => (p.verificationStatus || p.status) === 'pending').length,
        totalServices: srvSnap.size,
        totalBookings: bookings.length,
        totalRevenue: payments.reduce((sum, p) => sum + Number(p.amount || 0), 0),
      },
      recentBookings,
    };
  },

  getUsers: async (params = {}) => {
    const { search = '', role = 'all', status = 'all', dateFrom = '', dateTo = '', sort = 'newest', page = 1, limit = 15 } = params;
    const [usersSnap, provSnap, bookSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'providers')),
      getDocs(collection(db, 'bookings')),
    ]);

    const allNonAdmin = usersSnap.docs
      .map(normalizeDoc)
      .filter((u) => !u.isDeleted && u.role !== 'admin');
    const provByUser = Object.fromEntries(
      provSnap.docs.map((d) => {
        const p = normalizeDoc(d);
        return [p.userId || p._id, p];
      })
    );
    const bookings = bookSnap.docs.map(normalizeDoc);

    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const stats = {
      totalUsers: allNonAdmin.length,
      totalCustomers: allNonAdmin.filter((u) => u.role === 'customer').length,
      totalProviders: allNonAdmin.filter((u) => u.role === 'provider').length,
      activeUsers: allNonAdmin.filter((u) => (u.accountStatus || (u.isActive !== false ? 'active' : 'suspended')) === 'active').length,
      inactiveUsers: allNonAdmin.filter((u) => u.accountStatus === 'inactive').length,
      suspendedUsers: allNonAdmin.filter((u) => (u.accountStatus || (u.isActive !== false ? 'active' : 'suspended')) === 'suspended').length,
      newRegistrations: allNonAdmin.filter((u) => u.createdAt && new Date(u.createdAt).getTime() >= thirtyDaysAgo).length,
    };

    let enriched = allNonAdmin.map((u) => {
      const prov = provByUser[u._id] || null;
      const totalBookings =
        u.role === 'provider' && prov
          ? bookings.filter((b) => b.providerId === prov._id).length
          : bookings.filter((b) => b.customerId === u._id).length;
      return {
        ...u,
        userCode: u.userCode || `USR-${u._id.slice(0, 6).toUpperCase()}`,
        accountStatus: u.accountStatus || (u.isActive !== false ? 'active' : 'suspended'),
        totalBookings,
        providerProfile: prov,
      };
    });

    if (role && role !== 'all') enriched = enriched.filter((u) => u.role === role);
    if (status && status !== 'all') enriched = enriched.filter((u) => u.accountStatus === status);
    if (dateFrom) {
      const fromTs = new Date(dateFrom).getTime();
      enriched = enriched.filter((u) => u.createdAt && new Date(u.createdAt).getTime() >= fromTs);
    }
    if (dateTo) {
      const toEnd = new Date(dateTo);
      toEnd.setHours(23, 59, 59, 999);
      enriched = enriched.filter((u) => u.createdAt && new Date(u.createdAt).getTime() <= toEnd.getTime());
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      enriched = enriched.filter(
        (u) =>
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.phone?.toLowerCase().includes(q) ||
          u.userCode?.toLowerCase().includes(q) ||
          u._id.toLowerCase().includes(q)
      );
    }

    if (sort === 'oldest') {
      enriched.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    } else if (sort === 'most_bookings') {
      enriched.sort((a, b) => b.totalBookings - a.totalBookings);
    } else {
      enriched.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    const total = enriched.length;
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.max(1, Number(limit) || 15);
    const pages = Math.max(1, Math.ceil(total / safeLimit));
    const users = enriched.slice((safePage - 1) * safeLimit, safePage * safeLimit);

    return { success: true, users, total, page: safePage, pages, stats };
  },

  getUserById: async (id) => {
    const userSnap = await getDoc(doc(db, 'users', id));
    const user = normalizeDoc(userSnap);
    if (!user || user.isDeleted) throw new Error('User not found');

    const [provSnap, bookSnap, paySnap, revSnap, logSnap] = await Promise.all([
      user.role === 'provider' ? getDoc(doc(db, 'providers', id)) : Promise.resolve(null),
      getDocs(
        query(
          collection(db, 'bookings'),
          where(user.role === 'provider' ? 'providerId' : 'customerId', '==', id)
        )
      ),
      getDocs(
        query(
          collection(db, 'payments'),
          where(user.role === 'provider' ? 'providerId' : 'customerId', '==', id)
        )
      ),
      getDocs(
        query(
          collection(db, 'reviews'),
          where(user.role === 'provider' ? 'providerId' : 'customerId', '==', id)
        )
      ),
      getDocs(query(collection(db, 'auditLogs'), where('targetUser', '==', id))),
    ]);

    const providerProfile = normalizeDoc(provSnap);
    const bookings = bookSnap.docs.map(normalizeDoc);
    const payments = paySnap.docs.map(normalizeDoc);
    const reviews = revSnap.docs.map(normalizeDoc);
    const auditLogs = logSnap.docs
      .map(normalizeDoc)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const completedBookings = bookings.filter((b) => b.status === 'Completed').length;
    const cancelledBookings = bookings.filter((b) => b.status === 'Cancelled').length;

    return {
      success: true,
      user: {
        ...user,
        userCode: user.userCode || `USR-${user._id.slice(0, 6).toUpperCase()}`,
        accountStatus: user.accountStatus || (user.isActive !== false ? 'active' : 'suspended'),
      },
      providerProfile,
      stats: {
        totalBookings: bookings.length,
        completedBookings,
        cancelledBookings,
        totalReviews: reviews.length,
        totalJobs: user.role === 'provider' ? bookings.length : undefined,
        completedJobs: user.role === 'provider' ? completedBookings : undefined,
        averageRating: user.role === 'provider' ? providerProfile?.rating || 0 : undefined,
      },
      bookings,
      payments,
      reviews,
      auditLogs,
    };
  },

  updateUser: async (id, payload) => {
    await updateDoc(doc(db, 'users', id), { ...payload, updatedAt: serverTimestamp() });
    await logAdminAction({
      action: 'USER_UPDATED',
      targetUser: id,
      details: `Updated profile details for user ${id}`,
    });
    return { success: true };
  },

  updateUserStatus: async (id, { accountStatus, isActive, reason = '' }) => {
    const nextStatus = accountStatus || (isActive ? 'active' : 'suspended');
    await updateDoc(doc(db, 'users', id), {
      accountStatus: nextStatus,
      isActive: nextStatus === 'active',
      suspendedReason: nextStatus === 'suspended' ? reason : '',
      updatedAt: serverTimestamp(),
    });
    await logAdminAction({
      action: `USER_${nextStatus.toUpperCase()}`,
      targetUser: id,
      details: `Changed status to ${nextStatus}${reason ? `: ${reason}` : ''}`,
    });
    return { success: true };
  },

  deleteUser: async (id) => {
    await updateDoc(doc(db, 'users', id), {
      isDeleted: true,
      isActive: false,
      accountStatus: 'inactive',
      deletedAt: serverTimestamp(),
    });
    await logAdminAction({
      action: 'USER_DELETED',
      targetUser: id,
      details: `Soft-deleted user ${id}; booking and payment records retained`,
    });
    return { success: true };
  },

  getProviders: async () => {
    const [provSnap, usersSnap, catSnap] = await Promise.all([
      getDocs(collection(db, 'providers')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'categories')),
    ]);
    const userMap = Object.fromEntries(usersSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const catMap = Object.fromEntries(catSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const providers = provSnap.docs.map(normalizeDoc).map((p) => ({
      ...p,
      user: userMap[p.userId] || { name: p.name, email: p.email, phone: p.phone },
      categories: (p.categories || (p.categoryId ? [p.categoryId] : [])).map(
        (cid) => catMap[cid] || { _id: cid, name: cid }
      ),
      verificationStatus: p.verificationStatus || p.status || 'pending',
    }));
    return { success: true, providers };
  },

  verifyProvider: async (id, verificationStatus) => {
    await updateDoc(doc(db, 'providers', id), {
      verificationStatus,
      status: verificationStatus,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction({
      action: 'PROVIDER_VERIFIED',
      targetProvider: id,
      details: `Updated provider verification status to ${verificationStatus}`,
    });
    return { success: true };
  },

  getBookings: async () => {
    const [bookSnap, usersSnap, provSnap, srvSnap] = await Promise.all([
      getDocs(collection(db, 'bookings')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'providers')),
      getDocs(collection(db, 'services')),
    ]);
    const userMap = Object.fromEntries(usersSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const provMap = Object.fromEntries(provSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const srvMap = Object.fromEntries(srvSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const bookings = bookSnap.docs
      .map(normalizeDoc)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .map((b) => ({
        ...b,
        customer: userMap[b.customerId] || b.customer,
        service: srvMap[b.serviceId] || b.service,
        provider: provMap[b.providerId]
          ? { ...provMap[b.providerId], user: userMap[provMap[b.providerId].userId] }
          : b.provider,
      }));
    return { success: true, bookings };
  },

  getReviews: async () => {
    const [revSnap, usersSnap, provSnap] = await Promise.all([
      getDocs(collection(db, 'reviews')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'providers')),
    ]);
    const userMap = Object.fromEntries(usersSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const provMap = Object.fromEntries(provSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const reviews = revSnap.docs.map(normalizeDoc).map((r) => ({
      ...r,
      customer: userMap[r.customerId] || r.customer,
      provider: provMap[r.providerId] || r.provider,
    }));
    return { success: true, reviews };
  },

  moderateReview: async (id, isVisible) => {
    await updateDoc(doc(db, 'reviews', id), { isVisible: Boolean(isVisible) });
    await logAdminAction({
      action: 'REVIEW_MODERATED',
      affectedEntityId: id,
      details: `Set review visibility to ${Boolean(isVisible)}`,
    });
    return { success: true };
  },

  getReports: async () => {
    const [bookSnap, srvSnap, catSnap, provSnap] = await Promise.all([
      getDocs(collection(db, 'bookings')),
      getDocs(collection(db, 'services')),
      getDocs(collection(db, 'categories')),
      getDocs(collection(db, 'providers')),
    ]);
    const srvMap = Object.fromEntries(srvSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const catMap = Object.fromEntries(catSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const byCat = {};
    bookSnap.docs.map(normalizeDoc).forEach((b) => {
      const catName = catMap[srvMap[b.serviceId]?.categoryId]?.name || 'General';
      if (!byCat[catName]) byCat[catName] = { _id: catName, bookings: 0, revenue: 0 };
      byCat[catName].bookings += 1;
      byCat[catName].revenue += Number(b.totalAmount || 0);
    });
    const topProviders = provSnap.docs
      .map(normalizeDoc)
      .filter((p) => (p.verificationStatus || p.status) === 'approved')
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 5);
    return {
      success: true,
      reports: { bookingsByCategory: Object.values(byCat), topProviders },
    };
  },

  getAdmins: async (params = {}) => {
    const { search = '', adminRole = 'all', status = 'all', sort = 'newest' } = params;
    const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'admin')));
    const allAdmins = snap.docs.map(normalizeDoc).filter((a) => !a.isDeleted);
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    const stats = {
      totalAdmins: allAdmins.length,
      activeAdmins: allAdmins.filter((a) => (a.accountStatus || 'active') === 'active').length,
      inactiveAdmins: allAdmins.filter((a) => a.accountStatus === 'inactive').length,
      suspendedAdmins: allAdmins.filter((a) => a.accountStatus === 'suspended').length,
      verifiedAdmins: allAdmins.filter((a) => a.isEmailVerified && a.isMobileVerified).length,
      recentLoginActivities: allAdmins.filter((a) => a.lastLoginAt && new Date(a.lastLoginAt).getTime() >= sevenDaysAgo).length,
    };

    let list = allAdmins.map((a) => ({
      ...a,
      adminCode: a.adminCode || `ADM-${a._id.slice(0, 6).toUpperCase()}`,
      accountStatus: a.accountStatus || (a.isActive !== false ? 'active' : 'suspended'),
    }));
    if (adminRole !== 'all') list = list.filter((a) => a.adminRole === adminRole);
    if (status !== 'all') list = list.filter((a) => a.accountStatus === status);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (a) =>
          a.name?.toLowerCase().includes(q) ||
          a.email?.toLowerCase().includes(q) ||
          a.adminCode?.toLowerCase().includes(q) ||
          a.department?.toLowerCase().includes(q)
      );
    }
    if (sort === 'oldest') {
      list.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    } else if (sort === 'last_login') {
      list.sort((a, b) => new Date(b.lastLoginAt || 0) - new Date(a.lastLoginAt || 0));
    } else {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
    return { success: true, admins: list, stats };
  },

  getAdminById: async (id) => {
    const snap = await getDoc(doc(db, 'users', id));
    const admin = normalizeDoc(snap);
    if (!admin || admin.role !== 'admin') throw new Error('Admin not found');
    const logSnap = await getDocs(query(collection(db, 'auditLogs'), where('adminId', '==', id)));
    const activityLogs = logSnap.docs
      .map(normalizeDoc)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return {
      success: true,
      admin: { ...admin, adminCode: admin.adminCode || `ADM-${admin._id.slice(0, 6).toUpperCase()}` },
      activityLogs,
    };
  },

  updateAdmin: async (id, payload) => {
    await updateDoc(doc(db, 'users', id), { ...payload, updatedAt: serverTimestamp() });
    await logAdminAction({ action: 'ADMIN_UPDATED', targetUser: id, details: `Updated admin ${id}` });
    return { success: true };
  },

  updateAdminStatus: async (id, { accountStatus, reason = '' }) => {
    await updateDoc(doc(db, 'users', id), {
      accountStatus,
      isActive: accountStatus === 'active',
      suspendedReason: accountStatus === 'suspended' ? reason : '',
      updatedAt: serverTimestamp(),
    });
    await logAdminAction({ action: `ADMIN_${accountStatus.toUpperCase()}`, targetUser: id, details: `Status: ${accountStatus}` });
    return { success: true };
  },

  deleteAdmin: async (id) => {
    await updateDoc(doc(db, 'users', id), {
      isDeleted: true,
      isActive: false,
      accountStatus: 'inactive',
      deletedAt: serverTimestamp(),
    });
    await logAdminAction({ action: 'ADMIN_DELETED', targetUser: id, details: `Soft-deleted admin ${id}` });
    return { success: true };
  },

  getActivityLogs: async (limitCount = 25) => {
    const [logSnap, usersSnap] = await Promise.all([
      getDocs(collection(db, 'auditLogs')),
      getDocs(collection(db, 'users')),
    ]);
    const userMap = Object.fromEntries(usersSnap.docs.map((d) => [d.id, normalizeDoc(d)]));
    const logs = logSnap.docs
      .map(normalizeDoc)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, limitCount)
      .map((l) => ({ ...l, admin: userMap[l.adminId] || null }));
    return { success: true, logs };
  },

  getSettings: async () => {
    const [setSnap, usersSnap, provSnap, srvSnap, catSnap, bookSnap, paySnap, revSnap, logSnap] =
      await Promise.all([
        getDoc(doc(db, 'settings', 'default')),
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'providers')),
        getDocs(collection(db, 'services')),
        getDocs(collection(db, 'categories')),
        getDocs(collection(db, 'bookings')),
        getDocs(collection(db, 'payments')),
        getDocs(collection(db, 'reviews')),
        getDocs(collection(db, 'auditLogs')),
      ]);

    const defaults = {
      general: { appName: 'LocalFinder', websiteUrl: window.location.origin, contactEmail: 'support@localservicefinder.com', contactPhone: '+91 90000 00001', address: 'Chennai, India', timezone: 'Asia/Kolkata', language: 'en', logoUrl: '' },
      userProvider: { allowCustomerRegistration: true, allowProviderRegistration: true, requireProviderVerification: true, requireDocuments: true, autoApproveProviders: false, allowAccountSuspension: true },
      booking: { autoConfirmBookings: false, autoAssignProvider: false, allowCancellation: true, allowRescheduling: true, cancellationWindowHours: 4, bookingExpirationMinutes: 60 },
      payment: { currency: 'INR', platformCommissionPercent: 10, serviceFeeAmount: 29, taxPercent: 18, allowRefunds: true, razorpayEnabled: true, upiEnabled: true, codEnabled: true },
      notifications: { emailEnabled: true, smsEnabled: false, pushEnabled: true, onRegistration: true, onBooking: true, onVerification: true, onPayment: true, onCancellation: true, onMessage: true },
      messaging: { enableDirectChat: true, bookingScopedOnly: true, allowAttachments: true, chatNotifications: true, allowSupportEscalation: true, adminAutoReceiveBookingChat: false },
      security: { minPasswordLength: 8, requireStrongPassword: true, enforceTwoFactorForAdmins: false, sessionTimeoutMinutes: 120, maxFailedLoginAttempts: 5, suspiciousLoginAlerts: true, enableAuditLogs: true },
      appearance: { logoUrl: '', faviconUrl: '', primaryColor: '#0f766e', accentColor: '#f59e0b', sidebarStyle: 'expanded', dashboardLayout: 'comfortable', themeMode: 'light' },
      system: { maintenanceMode: false, maintenanceMessage: 'Scheduled maintenance in progress.', apiRateLimitPerMin: 200, lastBackupAt: null },
      rolesMatrix: {
        super_admin: { view: true, create: true, edit: true, delete: true, approve: true },
        admin: { view: true, create: true, edit: true, delete: false, approve: true },
        booking_manager: { view: true, create: false, edit: true, delete: false, approve: true },
        provider_manager: { view: true, create: false, edit: true, delete: false, approve: true },
        customer_support: { view: true, create: false, edit: true, delete: false, approve: false },
        finance_manager: { view: true, create: false, edit: true, delete: false, approve: true },
      },
    };

    const existing = setSnap.exists() ? setSnap.data() : {};
    const settings = { ...defaults, ...existing };
    const recentLogs = logSnap.docs
      .map(normalizeDoc)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 20);

    return {
      success: true,
      settings,
      storageStats: {
        users: usersSnap.size,
        providers: provSnap.size,
        services: srvSnap.size,
        categories: catSnap.size,
        bookings: bookSnap.size,
        payments: paySnap.size,
        reviews: revSnap.size,
        auditLogs: logSnap.size,
      },
      recentLogs,
    };
  },

  updateSettingsSection: async (section, payload) => {
    const data = section === 'messaging' ? { ...payload, adminAutoReceiveBookingChat: false } : payload;
    await setDoc(doc(db, 'settings', 'default'), { [section]: data, updatedAt: serverTimestamp() }, { merge: true });
    await logAdminAction({ action: 'SETTINGS_UPDATED', affectedEntityId: `settings:${section}`, details: `Updated ${section} settings` });
    const res = await adminService.getSettings();
    return { success: true, settings: res.settings };
  },
};
