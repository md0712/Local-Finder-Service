import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Shield,
  ShieldCheck,
  UserCheck,
  UserMinus,
  Ban,
  Trash2,
  Eye,
  Pencil,
  Search,
  SlidersHorizontal,
  Plus,
  Activity,
  X,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatDate';
import { getErrorMessage, getInitials } from '../../utils/helpers';

const ADMIN_ROLE_OPTIONS = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'admin', label: 'Admin' },
  { value: 'booking_manager', label: 'Booking Manager' },
  { value: 'provider_manager', label: 'Provider Manager' },
  { value: 'customer_support', label: 'Customer Support' },
  { value: 'finance_manager', label: 'Finance Manager' },
];

const ALL_PERMISSIONS = [
  { id: 'manage_admins', label: 'Manage Admins' },
  { id: 'manage_users', label: 'Manage Users' },
  { id: 'manage_providers', label: 'Manage Providers' },
  { id: 'manage_bookings', label: 'Manage Bookings' },
  { id: 'manage_finance', label: 'Manage Finance' },
  { id: 'manage_support', label: 'Customer Support' },
  { id: 'manage_categories', label: 'Manage Categories' },
  { id: 'manage_reviews', label: 'Moderate Reviews' },
  { id: 'view_reports', label: 'View Reports' },
];

const ROLE_DEFAULT_PERMS = {
  super_admin: ALL_PERMISSIONS.map((p) => p.id),
  admin: [
    'manage_users',
    'manage_providers',
    'manage_bookings',
    'manage_support',
    'manage_categories',
    'manage_reviews',
    'view_reports',
  ],
  booking_manager: ['manage_bookings'],
  provider_manager: ['manage_providers'],
  customer_support: ['manage_support', 'manage_users', 'manage_reviews'],
  finance_manager: ['manage_finance', 'view_reports'],
};

const ROLE_LABELS = Object.fromEntries(ADMIN_ROLE_OPTIONS.map((r) => [r.value, r.label]));

const STATUS_STYLES = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-stone-100 text-stone-700 border-stone-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
};

const ManageAdmins = () => {
  const [admins, setAdmins] = useState([]);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    totalAdmins: 0,
    activeAdmins: 0,
    inactiveAdmins: 0,
    suspendedAdmins: 0,
    verifiedAdmins: 0,
    recentLoginActivities: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    adminRole: 'all',
    status: 'all',
    sort: 'newest',
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    adminUsername: '',
    adminRole: 'admin',
    department: 'Operations',
    permissions: ROLE_DEFAULT_PERMS.admin,
    isEmailVerified: true,
    isMobileVerified: false,
    twoFactorEnabled: false,
  });
  const [creating, setCreating] = useState(false);

  const [editingAdmin, setEditingAdmin] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    department: '',
    adminRole: 'admin',
    permissions: [],
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmModal, setConfirmModal] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const activeFilterCount =
    (filters.adminRole !== 'all' ? 1 : 0) +
    (filters.status !== 'all' ? 1 : 0) +
    (filters.sort !== 'newest' ? 1 : 0);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [adminsRes, logsRes] = await Promise.all([
        api.get('/admin/admins', { params: filters }),
        api.get('/admin/activity-logs', { params: { limit: 25 } }),
      ]);
      setAdmins(adminsRes.data.admins || []);
      setStats(adminsRes.data.stats || {});
      setLogs(logsRes.data.logs || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/admin/admins', createForm);
      toast.success('Admin account created');
      setCreateOpen(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        adminUsername: '',
        adminRole: 'admin',
        department: 'Operations',
        permissions: ROLE_DEFAULT_PERMS.admin,
        isEmailVerified: true,
        isMobileVerified: false,
        twoFactorEnabled: false,
      });
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (a) => {
    setEditingAdmin(a);
    setEditForm({
      name: a.name || '',
      phone: a.phone || '',
      department: a.department || 'Operations',
      adminRole: a.adminRole || 'admin',
      permissions: a.permissions?.length
        ? a.permissions
        : ROLE_DEFAULT_PERMS[a.adminRole || 'admin'] || [],
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingAdmin) return;
    setSavingEdit(true);
    try {
      await api.put(`/admin/admins/${editingAdmin._id}`, editForm);
      toast.success('Admin updated');
      setEditingAdmin(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleStatusChange = async (admin, accountStatus, reason = '') => {
    setProcessing(true);
    try {
      await api.put(`/admin/admins/${admin._id}/status`, { accountStatus, reason });
      toast.success(`Admin status updated to ${accountStatus}`);
      setConfirmModal(null);
      setSuspendReason('');
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteAdmin = async (admin) => {
    setProcessing(true);
    try {
      await api.delete(`/admin/admins/${admin._id}`);
      toast.success('Admin account deleted safely');
      setConfirmModal(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  const statCards = [
    { label: 'Total Admins', value: stats.totalAdmins || 0, icon: Shield, color: 'bg-teal-50 text-teal-700' },
    { label: 'Active Admins', value: stats.activeAdmins || 0, icon: UserCheck, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Inactive Admins', value: stats.inactiveAdmins || 0, icon: UserMinus, color: 'bg-stone-100 text-stone-700' },
    { label: 'Suspended Admins', value: stats.suspendedAdmins || 0, icon: Ban, color: 'bg-rose-50 text-rose-700' },
    { label: 'Verified Admins', value: stats.verifiedAdmins || 0, icon: ShieldCheck, color: 'bg-sky-50 text-sky-700' },
    { label: 'Recent Logins', value: stats.recentLoginActivities || 0, icon: Clock, color: 'bg-amber-50 text-amber-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">
            Admin Management & Activity Monitoring
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Manage administrator roles, verification, security alerts, and immutable activity logs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="btn-primary text-xs"
        >
          <Plus className="h-4 w-4" /> Create Admin
        </button>
      </div>

      {/* Summary Statistics */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card-surface flex flex-col justify-between gap-2.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-stone-500">{card.label}</p>
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold tracking-tight text-stone-900">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Search & Filter Toggle */}
      <div className="card-surface space-y-3.5 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              placeholder="Search admin name, email, phone, department, or Admin ID..."
              className="input-field h-10 pl-10 text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition ${
              showFilters || activeFilterCount > 0
                ? 'border-teal-600 bg-teal-50 text-teal-800'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-teal-700 px-1.5 text-[11px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="grid gap-3.5 border-t border-stone-100 pt-3.5 sm:grid-cols-3">
            <select
              aria-label="Filter by admin role"
              value={filters.adminRole}
              onChange={(e) => setFilters((p) => ({ ...p, adminRole: e.target.value }))}
              className="input-field h-10 text-sm"
            >
              <option value="all">All Admin Roles</option>
              {ADMIN_ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by admin status"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
              className="input-field h-10 text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>

            <select
              aria-label="Sort admins"
              value={filters.sort}
              onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
              className="input-field h-10 text-sm"
            >
              <option value="newest">Newest Admins</option>
              <option value="oldest">Oldest Admins</option>
              <option value="last_login">Recent Login</option>
            </select>
          </div>
        )}
      </div>

      {/* Admins Table */}
      {loading ? (
        <Loader text="Loading administrators..." />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3.5 font-semibold">Admin</th>
                <th className="px-4 py-3.5 font-semibold">Contact</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">Role</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">Department</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">Created</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">Last Login</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">Status</th>
                <th className="whitespace-nowrap px-5 py-3.5 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 bg-white">
              {admins.map((a) => {
                const status = a.accountStatus || (a.isActive ? 'active' : 'suspended');
                const hasCustomAvatar = a.avatar && !a.avatar.includes('default-avatar.png');
                const iconBtn =
                  'inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg transition-colors';

                return (
                  <tr key={a._id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3.5 align-middle">
                      <Link to={`/admin/admins/${a._id}`} className="group flex items-center gap-3">
                        {hasCustomAvatar ? (
                          <img
                            src={a.avatar}
                            alt={a.name}
                            className="h-9 w-9 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                            {getInitials(a.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-semibold text-stone-900 group-hover:text-teal-700">
                              {a.name}
                            </p>
                            <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stone-600">
                              {a.adminCode}
                            </span>
                          </div>
                          <p className="truncate text-xs text-stone-500">
                            @{a.adminUsername || 'admin'}
                          </p>
                        </div>
                      </Link>
                    </td>

                    <td className="px-4 py-3.5 align-middle">
                      <p className="text-xs font-medium text-stone-800">{a.email}</p>
                      <p className="text-xs text-stone-500">{a.phone || '—'}</p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                      <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                        {ROLE_LABELS[a.adminRole] || a.adminRole}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-middle text-xs font-medium text-stone-700">
                      {a.department || 'Operations'}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-middle text-xs text-stone-600">
                      {formatDate(a.createdAt)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-middle text-xs text-stone-600">
                      {a.lastLoginAt ? formatDate(a.lastLoginAt) : 'Never'}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          STATUS_STYLES[status] || STATUS_STYLES.inactive
                        }`}
                      >
                        {status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-3.5 align-middle">
                      <div className="flex flex-nowrap items-center justify-center gap-1.5">
                        <Link
                          to={`/admin/admins/${a._id}`}
                          title="View Details"
                          aria-label={`View ${a.name}`}
                          className={`${iconBtn} text-stone-600 hover:bg-stone-100 hover:text-stone-900`}
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(a)}
                          title="Edit Admin"
                          aria-label={`Edit ${a.name}`}
                          className={`${iconBtn} text-stone-600 hover:bg-stone-100 hover:text-stone-900`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {a.adminRole !== 'super_admin' && (
                          <>
                            {status !== 'active' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(a, 'active')}
                                title="Activate Admin"
                                aria-label={`Activate ${a.name}`}
                                className={`${iconBtn} text-emerald-700 hover:bg-emerald-50`}
                              >
                                <UserCheck className="h-4 w-4" />
                              </button>
                            )}
                            {status === 'active' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(a, 'inactive')}
                                title="Deactivate Admin"
                                aria-label={`Deactivate ${a.name}`}
                                className={`${iconBtn} text-stone-600 hover:bg-stone-100`}
                              >
                                <UserMinus className="h-4 w-4" />
                              </button>
                            )}
                            {status !== 'suspended' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSuspendReason('');
                                  setConfirmModal({ type: 'suspend', admin: a });
                                }}
                                title="Suspend Admin"
                                aria-label={`Suspend ${a.name}`}
                                className={`${iconBtn} text-amber-700 hover:bg-amber-50`}
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmModal({ type: 'delete', admin: a })}
                              title="Delete Admin"
                              aria-label={`Delete ${a.name}`}
                              className={`${iconBtn} text-rose-700 hover:bg-rose-50`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Immutable Admin Activity Log */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-extrabold text-stone-900">
              Admin Activity Log (Immutable Audit Trail)
            </h2>
          </div>
          <span className="text-xs font-medium text-stone-500">Latest {logs.length} actions</span>
        </div>

        {logs.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">No admin activity recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-stone-100 text-[11px] uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-2.5">Admin</th>
                  <th className="px-4 py-2.5">Activity</th>
                  <th className="px-4 py-2.5">Date & Time</th>
                  <th className="px-4 py-2.5">IP Address</th>
                  <th className="px-4 py-2.5">Affected ID</th>
                  <th className="px-4 py-2.5">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-2.5 font-semibold text-stone-900">
                      {log.admin?.name || 'Admin'}
                    </td>
                    <td className="px-4 py-2.5 text-stone-700">
                      <span className="font-mono text-[11px] font-bold text-teal-800">
                        {log.action}
                      </span>{' '}
                      — {log.details}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-stone-500">
                      {formatDate(log.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-stone-600">
                      {log.ipAddress || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-stone-600">
                      {log.affectedEntityId || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold capitalize ${
                          log.result === 'failed'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {log.result || 'success'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Admin Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-900">Create Administrator</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAdmin} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Full Name</label>
                  <input
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Username</label>
                  <input
                    type="text"
                    value={createForm.adminUsername}
                    onChange={(e) => setCreateForm((p) => ({ ...p, adminUsername: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Email</label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Mobile</label>
                  <input
                    type="text"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Strong Password (8+ chars, upper, lower, number, symbol)
                </label>
                <input
                  type="password"
                  required
                  value={createForm.password}
                  onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
                  className="input-field text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Admin Role</label>
                  <select
                    value={createForm.adminRole}
                    onChange={(e) => {
                      const role = e.target.value;
                      setCreateForm((p) => ({
                        ...p,
                        adminRole: role,
                        permissions: ROLE_DEFAULT_PERMS[role] || [],
                      }));
                    }}
                    className="input-field text-sm"
                  >
                    {ADMIN_ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Department</label>
                  <input
                    type="text"
                    value={createForm.department}
                    onChange={(e) => setCreateForm((p) => ({ ...p, department: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-600">Permissions</label>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-stone-200 p-3 text-xs">
                  {ALL_PERMISSIONS.map((perm) => (
                    <label key={perm.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={createForm.permissions.includes(perm.id)}
                        onChange={(e) =>
                          setCreateForm((p) => ({
                            ...p,
                            permissions: e.target.checked
                              ? [...p.permissions, perm.id]
                              : p.permissions.filter((x) => x !== perm.id),
                          }))
                        }
                        className="h-3.5 w-3.5 rounded border-stone-300 text-teal-700"
                      />
                      <span>{perm.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-stone-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={createForm.isEmailVerified}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, isEmailVerified: e.target.checked }))
                    }
                  />
                  Email Verified
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={createForm.isMobileVerified}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, isMobileVerified: e.target.checked }))
                    }
                  />
                  Mobile Verified
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={createForm.twoFactorEnabled}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, twoFactorEnabled: e.target.checked }))
                    }
                  />
                  2FA Enabled
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn-primary text-xs">
                  {creating ? 'Creating...' : 'Create Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Admin Modal */}
      {editingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-900">Edit Admin & Permissions</h2>
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Mobile</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Admin Role</label>
                  <select
                    value={editForm.adminRole}
                    onChange={(e) => {
                      const role = e.target.value;
                      setEditForm((p) => ({
                        ...p,
                        adminRole: role,
                        permissions: ROLE_DEFAULT_PERMS[role] || [],
                      }));
                    }}
                    className="input-field text-sm"
                  >
                    {ADMIN_ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Department</label>
                  <input
                    type="text"
                    value={editForm.department}
                    onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-600">Permissions</label>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-stone-200 p-3 text-xs">
                  {ALL_PERMISSIONS.map((perm) => (
                    <label key={perm.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editForm.permissions.includes(perm.id)}
                        onChange={(e) =>
                          setEditForm((p) => ({
                            ...p,
                            permissions: e.target.checked
                              ? [...p.permissions, perm.id]
                              : p.permissions.filter((x) => x !== perm.id),
                          }))
                        }
                        className="h-3.5 w-3.5 rounded border-stone-300 text-teal-700"
                      />
                      <span>{perm.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAdmin(null)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="btn-primary text-xs">
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card-surface w-full max-w-md p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-stone-900">
                  {confirmModal.type === 'delete'
                    ? 'Confirm Admin Deletion'
                    : 'Confirm Admin Suspension'}
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  {confirmModal.type === 'delete'
                    ? `Delete admin ${confirmModal.admin.name}? Activity logs remain immutable and preserved.`
                    : `Suspend ${confirmModal.admin.name}? They will immediately lose dashboard access.`}
                </p>
              </div>
            </div>

            {confirmModal.type === 'suspend' && (
              <div className="mt-4">
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Reason (optional)
                </label>
                <input
                  type="text"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Security review or role change"
                  className="input-field text-sm"
                />
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() =>
                  confirmModal.type === 'delete'
                    ? handleDeleteAdmin(confirmModal.admin)
                    : handleStatusChange(confirmModal.admin, 'suspended', suspendReason)
                }
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {processing
                  ? 'Processing...'
                  : confirmModal.type === 'delete'
                  ? 'Delete Admin'
                  : 'Suspend Admin'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAdmins;
