import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Users,
  UserCheck,
  Briefcase,
  ShieldAlert,
  UserPlus,
  Search,
  SlidersHorizontal,
  Eye,
  Edit3,
  Trash2,
  Ban,
  CheckCircle2,
  PowerOff,
  RotateCcw,
  MessageSquare,
  MoreVertical,
  X,
  AlertTriangle,
} from 'lucide-react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import Pagination from '../../components/common/Pagination';
import { formatDate } from '../../utils/formatDate';
import { getErrorMessage, getInitials } from '../../utils/helpers';

const STATUS_BADGES = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-stone-100 text-stone-700 border-stone-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
};

const ROLE_BADGES = {
  customer: 'bg-sky-50 text-sky-700',
  provider: 'bg-teal-50 text-teal-800',
  admin: 'bg-amber-50 text-amber-800',
};

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalCustomers: 0,
    totalProviders: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    suspendedUsers: 0,
    newRegistrations: 0,
  });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState({
    search: '',
    role: 'all',
    status: 'all',
    dateFrom: '',
    dateTo: '',
    sort: 'newest',
  });

  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', phone: '', city: '', state: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmModal, setConfirmModal] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [processingAction, setProcessingAction] = useState(false);
  const [openMenuUserId, setOpenMenuUserId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount =
    (filters.role !== 'all' ? 1 : 0) +
    (filters.status !== 'all' ? 1 : 0) +
    (filters.dateFrom ? 1 : 0) +
    (filters.dateTo ? 1 : 0) +
    (filters.sort !== 'newest' ? 1 : 0);

  useEffect(() => {
    const handleDocClick = (e) => {
      if (!e.target.closest('[data-user-actions-menu]')) {
        setOpenMenuUserId(null);
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users', {
        params: {
          ...filters,
          page,
          limit: 15,
        },
      });
      setUsers(res.data.users || []);
      setSelectedIds([]);
      setStats(res.data.stats || {});
      setPages(res.data.pages || 1);
      setTotal(res.data.total || 0);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      role: 'all',
      status: 'all',
      dateFrom: '',
      dateTo: '',
      sort: 'newest',
    });
    setPage(1);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setEditForm({
      name: u.name || '',
      phone: u.phone || '',
      city: u.address?.city || '',
      state: u.address?.state || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    try {
      await api.put(`/admin/users/${editingUser._id}`, {
        name: editForm.name,
        phone: editForm.phone,
        address: {
          city: editForm.city,
          state: editForm.state,
        },
      });
      toast.success('User details updated');
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleStatusChange = async (user, nextStatus, reason = '') => {
    setProcessingAction(true);
    try {
      await api.put(`/admin/users/${user._id}/status`, {
        accountStatus: nextStatus,
        reason,
      });
      toast.success(`User account ${nextStatus === 'active' ? 'activated' : nextStatus}`);
      setConfirmModal(null);
      setSuspendReason('');
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProcessingAction(false);
    }
  };

  const handleDeleteUser = async (user) => {
    setProcessingAction(true);
    try {
      await api.delete(`/admin/users/${user._id}`);
      toast.success('User deleted. Booking and payment records retained.');
      setConfirmModal(null);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProcessingAction(false);
    }
  };

  const selectableUsers = users.filter((u) => u.role !== 'admin');
  const allSelected =
    selectableUsers.length > 0 && selectableUsers.every((u) => selectedIds.includes(u._id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableUsers.map((u) => u._id));
    }
  };

  const toggleSelectOne = (userId) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleBulkStatus = async (nextStatus) => {
    if (!selectedIds.length) return;
    setProcessingAction(true);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          api.put(`/admin/users/${id}/status`, { accountStatus: nextStatus })
        )
      );
      toast.success(`Updated ${selectedIds.length} user(s) to ${nextStatus}`);
      setSelectedIds([]);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProcessingAction(false);
    }
  };

  const statCards = [
    { label: 'Total Users', value: stats.totalUsers || 0, icon: Users, color: 'bg-teal-50 text-teal-700' },
    { label: 'Total Customers', value: stats.totalCustomers || 0, icon: UserCheck, color: 'bg-sky-50 text-sky-700' },
    { label: 'Total Providers', value: stats.totalProviders || 0, icon: Briefcase, color: 'bg-indigo-50 text-indigo-700' },
    { label: 'Active Users', value: stats.activeUsers || 0, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Suspended Users', value: stats.suspendedUsers || 0, icon: ShieldAlert, color: 'bg-rose-50 text-rose-700' },
    { label: 'New (30 Days)', value: stats.newRegistrations || 0, icon: UserPlus, color: 'bg-amber-50 text-amber-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Manage Users</h1>
          <p className="mt-1 text-sm text-stone-500">
            Search, filter, verify, and manage all registered customers, providers, and admins.
          </p>
        </div>
        <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
          {total} matching {total === 1 ? 'user' : 'users'}
        </span>
      </div>

      {/* Summary Statistics */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="card-surface flex flex-col justify-between gap-2.5 p-4 transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-stone-500">{card.label}</p>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.color}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold tracking-tight text-stone-900">
                {card.value}
              </p>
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
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Search name, email, phone, or User ID..."
              className="input-field h-10 pl-10 text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-label="Toggle filters"
            aria-expanded={showFilters}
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

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg px-2.5 py-2 text-xs font-semibold text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
            >
              Reset
            </button>
          )}
        </div>

        {showFilters && (
          <div className="grid gap-3.5 border-t border-stone-100 pt-3.5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Role
              </label>
              <select
                aria-label="Filter by role"
                value={filters.role}
                onChange={(e) => handleFilterChange('role', e.target.value)}
                className="input-field h-10 text-sm"
              >
                <option value="all">All Roles</option>
                <option value="customer">Customer</option>
                <option value="provider">Provider</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Status
              </label>
              <select
                aria-label="Filter by status"
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="input-field h-10 text-sm"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Sort By
              </label>
              <select
                aria-label="Sort users"
                value={filters.sort}
                onChange={(e) => handleFilterChange('sort', e.target.value)}
                className="input-field h-10 text-sm"
              >
                <option value="newest">Newest Users</option>
                <option value="oldest">Oldest Users</option>
                <option value="most_bookings">Most Bookings</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Registered From
              </label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                className="input-field h-10 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Registered To
              </label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                className="input-field h-10 text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {/* Bulk Selection Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-2.5 text-xs">
          <span className="font-bold text-teal-900">
            {selectedIds.length} {selectedIds.length === 1 ? 'user' : 'users'} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={processingAction}
              onClick={() => handleBulkStatus('active')}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Activate
            </button>
            <button
              type="button"
              disabled={processingAction}
              onClick={() => handleBulkStatus('inactive')}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              Deactivate
            </button>
            <button
              type="button"
              disabled={processingAction}
              onClick={() => handleBulkStatus('suspended')}
              className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              Suspend
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2 py-1.5 font-semibold text-stone-600 hover:text-stone-900"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Users Table */}
      {loading ? (
        <Loader text="Loading users..." />
      ) : users.length === 0 ? (
        <div className="card-surface py-14 text-center text-sm text-stone-500">
          No users match the selected filters.
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="w-10 px-4 py-3.5 text-center">
                  <input
                    type="checkbox"
                    aria-label="Select all users"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-stone-300 text-teal-700 focus:ring-teal-600"
                  />
                </th>
                <th className="px-4 py-3.5 font-semibold">User</th>
                <th className="px-4 py-3.5 font-semibold">Contact</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">Type</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">Registered</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-semibold">Status</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-center font-semibold">Bookings</th>
                <th className="w-24 whitespace-nowrap px-5 py-3.5 text-center font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 bg-white">
              {users.map((u, idx) => {
                const status = u.accountStatus || (u.isActive ? 'active' : 'suspended');
                const hasCustomAvatar =
                  u.avatar && !u.avatar.includes('default-avatar.png');
                const isMenuOpen = openMenuUserId === u._id;
                const openUpward = idx >= users.length - 2 && users.length > 2;
                const isSelected = selectedIds.includes(u._id);

                return (
                  <tr
                    key={u._id}
                    className={isSelected ? 'bg-teal-50/40' : 'hover:bg-stone-50/70'}
                  >
                    <td className="w-10 px-4 py-3.5 text-center align-middle">
                      {u.role !== 'admin' ? (
                        <input
                          type="checkbox"
                          aria-label={`Select ${u.name}`}
                          checked={isSelected}
                          onChange={() => toggleSelectOne(u._id)}
                          className="h-4 w-4 rounded border-stone-300 text-teal-700 focus:ring-teal-600"
                        />
                      ) : (
                        <span className="text-xs text-stone-300">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-middle">
                      <Link
                        to={`/admin/users/${u._id}`}
                        className="group flex items-center gap-3"
                      >
                        {hasCustomAvatar ? (
                          <img
                            src={u.avatar}
                            alt={u.name}
                            className="h-9 w-9 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                            {getInitials(u.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-semibold text-stone-900 group-hover:text-teal-700">
                              {u.name}
                            </p>
                            <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stone-600">
                              {u.userCode}
                            </span>
                          </div>
                          {u.providerProfile?.businessName && (
                            <p className="truncate text-xs text-stone-500">
                              {u.providerProfile.businessName}
                            </p>
                          )}
                        </div>
                      </Link>
                    </td>

                    <td className="px-4 py-3.5 align-middle">
                      <p className="text-xs font-medium text-stone-800">{u.email}</p>
                      <p className="text-xs text-stone-500">{u.phone || '—'}</p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          ROLE_BADGES[u.role] || 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-middle text-xs text-stone-600">
                      {formatDate(u.createdAt)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          STATUS_BADGES[status] || STATUS_BADGES.inactive
                        }`}
                      >
                        {status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-center align-middle font-semibold text-stone-800">
                      {u.totalBookings ?? 0}
                    </td>

                    <td className="whitespace-nowrap px-5 py-3.5 text-center align-middle">
                      <div className="relative inline-flex justify-center" data-user-actions-menu>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuUserId((prev) => (prev === u._id ? null : u._id))
                          }
                          title="More actions"
                          aria-label={`More actions for ${u.name}`}
                          aria-expanded={isMenuOpen}
                          className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>

                        {isMenuOpen && (
                          <div
                            className={`absolute right-0 z-30 w-48 rounded-xl border border-stone-200 bg-white py-1.5 text-left shadow-lg ${
                              openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                            }`}
                          >
                            <Link
                              to={`/admin/users/${u._id}`}
                              onClick={() => setOpenMenuUserId(null)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                            >
                              <Eye className="h-4 w-4 text-stone-500" /> View Details
                            </Link>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuUserId(null);
                                openEditModal(u);
                              }}
                              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                            >
                              <Edit3 className="h-4 w-4 text-stone-500" /> Edit User
                            </button>

                            {u.role !== 'admin' && (
                              <>
                                <Link
                                  to={`/admin/chat?peer=${u._id}`}
                                  onClick={() => setOpenMenuUserId(null)}
                                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                                >
                                  <MessageSquare className="h-4 w-4 text-stone-500" /> Support Message
                                </Link>

                                <div className="my-1 border-t border-stone-100" />

                                {status === 'suspended' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuUserId(null);
                                      handleStatusChange(u, 'active');
                                    }}
                                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                                  >
                                    <RotateCcw className="h-4 w-4" /> Restore Account
                                  </button>
                                ) : status === 'inactive' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuUserId(null);
                                      handleStatusChange(u, 'active');
                                    }}
                                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                                  >
                                    <CheckCircle2 className="h-4 w-4" /> Activate Account
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuUserId(null);
                                        handleStatusChange(u, 'inactive');
                                      }}
                                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                                    >
                                      <PowerOff className="h-4 w-4 text-stone-500" /> Deactivate
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuUserId(null);
                                        setSuspendReason('');
                                        setConfirmModal({ type: 'suspend', user: u });
                                      }}
                                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                                    >
                                      <Ban className="h-4 w-4" /> Suspend Account
                                    </button>
                                  </>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuUserId(null);
                                    setConfirmModal({ type: 'delete', user: u });
                                  }}
                                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-4 w-4" /> Delete User
                                </button>
                              </>
                            )}
                          </div>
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

      <Pagination page={page} pages={pages} onPageChange={setPage} />

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card-surface w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-stone-900">Edit User Details</h2>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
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
                <label className="mb-1 block text-xs font-semibold text-stone-600">Mobile Number</label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                  className="input-field text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">City</label>
                  <input
                    type="text"
                    value={editForm.city}
                    onChange={(e) => setEditForm((p) => ({ ...p, city: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">State</label>
                  <input
                    type="text"
                    value={editForm.state}
                    onChange={(e) => setEditForm((p) => ({ ...p, state: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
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

      {/* Confirmation Modal (Suspend / Delete) */}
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
                    ? 'Confirm User Deletion'
                    : 'Confirm Account Suspension'}
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  {confirmModal.type === 'delete'
                    ? `Are you sure you want to delete ${confirmModal.user.name}? Their account will be deactivated, while booking and payment records are retained for compliance.`
                    : `Suspend ${confirmModal.user.name}'s account? They will not be able to sign in until restored.`}
                </p>
              </div>
            </div>

            {confirmModal.type === 'suspend' && (
              <div className="mt-4">
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Suspension Reason (optional)
                </label>
                <input
                  type="text"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="e.g. Policy violation or verification issue"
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
                disabled={processingAction}
                onClick={() =>
                  confirmModal.type === 'delete'
                    ? handleDeleteUser(confirmModal.user)
                    : handleStatusChange(confirmModal.user, 'suspended', suspendReason)
                }
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                {processingAction
                  ? 'Processing...'
                  : confirmModal.type === 'delete'
                  ? 'Delete Account'
                  : 'Suspend Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageUsers;
