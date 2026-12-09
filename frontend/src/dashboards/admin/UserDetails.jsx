import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  ShieldCheck,
  Star,
  Ban,
  CheckCircle2,
  RotateCcw,
  Trash2,
  Briefcase,
  Clock,
  CreditCard,
  FileText,
} from 'lucide-react';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatDate';
import { formatCurrency } from '../../utils/formatCurrency';
import { getErrorMessage, getInitials } from '../../utils/helpers';

const StatusBadge = ({ status }) => {
  const s = String(status || '').toLowerCase();
  const styles =
    s === 'approved' || s === 'completed' || s === 'paid' || s === 'confirmed'
      ? 'bg-emerald-50 text-emerald-700'
      : s === 'rejected' || s === 'cancelled' || s === 'failed'
      ? 'bg-rose-50 text-rose-700'
      : 'bg-amber-50 text-amber-800';
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${styles}`}>
      {status}
    </span>
  );
};

const UserDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('bookings');

  const loadUser = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/users/${id}`);
      setData(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const handleStatusChange = async (accountStatus) => {
    if (accountStatus === 'suspended' && !window.confirm('Suspend this user account?')) return;
    try {
      await api.put(`/admin/users/${id}/status`, { accountStatus });
      toast.success(`Account status updated to ${accountStatus}`);
      loadUser();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleVerifyProvider = async (verificationStatus) => {
    if (!data?.providerProfile?._id) return;
    try {
      await api.put(`/admin/providers/${data.providerProfile._id}/verify`, { verificationStatus });
      toast.success(`Provider ${verificationStatus}`);
      loadUser();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteUser = async () => {
    if (
      !window.confirm(
        'Delete this user account? Booking and payment records will be preserved for retention.'
      )
    ) {
      return;
    }
    try {
      await api.delete(`/admin/users/${id}`);
      toast.success('User account deleted');
      navigate('/admin/users');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Loader text="Loading user details..." />;
  if (!data?.user) {
    return <div className="py-16 text-center text-sm text-stone-500">User not found.</div>;
  }

  const { user, providerProfile, stats, bookings = [], payments = [], reviews = [], auditLogs = [] } =
    data;
  const hasCustomAvatar = user.avatar && !user.avatar.includes('default-avatar.png');
  const status = user.accountStatus || (user.isActive ? 'active' : 'suspended');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Manage Users
        </Link>

        {user.role !== 'admin' && (
          <div className="flex flex-wrap items-center gap-2">
            {status !== 'active' ? (
              <button
                type="button"
                onClick={() => handleStatusChange('active')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {status === 'suspended' ? 'Restore Account' : 'Activate Account'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleStatusChange('inactive')}
                  className="btn-secondary text-xs"
                >
                  Deactivate
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange('suspended')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
                >
                  <Ban className="h-3.5 w-3.5" /> Suspend
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleDeleteUser}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        )}
      </div>

      {/* User Profile Card */}
      <div className="card-surface p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            {hasCustomAvatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="h-16 w-16 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-xl font-extrabold text-white">
                {getInitials(user.name)}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold text-stone-900">{user.name}</h1>
                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-stone-700">
                  {user.userCode}
                </span>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-teal-800">
                  {user.role}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    status === 'active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : status === 'suspended'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {status}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-stone-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-teal-700" /> {user.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-teal-700" /> {user.phone || 'Not provided'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-teal-700" />{' '}
                  {user.address?.city || 'No city set'}
                  {user.address?.state ? `, ${user.address.state}` : ''}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-teal-700" /> Joined {formatDate(user.createdAt)}
                </span>
                {user.lastLoginAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-stone-400" /> Last login{' '}
                    {formatDate(user.lastLoginAt)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Role-Specific Stats & Provider Verification */}
      {user.role === 'provider' && providerProfile ? (
        <div className="card-surface space-y-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Service Provider Business Profile
              </p>
              <h2 className="mt-1 text-lg font-extrabold text-stone-900">
                {providerProfile.businessName}
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                Owner: {user.name} • Location: {providerProfile.address?.city || '—'} (
                {providerProfile.serviceRadiusKm || 15} km radius)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={providerProfile.verificationStatus} />
              {providerProfile.verificationStatus !== 'approved' && (
                <button
                  type="button"
                  onClick={() => handleVerifyProvider('approved')}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve Provider
                </button>
              )}
              {providerProfile.verificationStatus !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => handleVerifyProvider('rejected')}
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Reject
                </button>
              )}
            </div>
          </div>

          {providerProfile.categories?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {providerProfile.categories.map((cat) => (
                <span
                  key={cat._id}
                  className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800"
                >
                  {cat.name}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-xs text-stone-500">Total Jobs</p>
              <p className="text-lg font-extrabold text-stone-900">{stats.totalJobs ?? 0}</p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-xs text-stone-500">Completed Jobs</p>
              <p className="text-lg font-extrabold text-emerald-700">{stats.completedJobs ?? 0}</p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-xs text-stone-500">Average Rating</p>
              <p className="flex items-center gap-1 text-lg font-extrabold text-stone-900">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {providerProfile.numReviews > 0
                  ? Number(providerProfile.rating).toFixed(1)
                  : 'New Provider'}
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-xs text-stone-500">Customer Reviews</p>
              <p className="text-lg font-extrabold text-stone-900">{stats.totalReviews ?? 0}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="card-surface p-4">
            <p className="text-xs text-stone-500">Total Bookings</p>
            <p className="mt-1 text-xl font-extrabold text-stone-900">{stats.totalBookings ?? 0}</p>
          </div>
          <div className="card-surface p-4">
            <p className="text-xs text-stone-500">Completed Bookings</p>
            <p className="mt-1 text-xl font-extrabold text-emerald-700">
              {stats.completedBookings ?? 0}
            </p>
          </div>
          <div className="card-surface p-4">
            <p className="text-xs text-stone-500">Cancelled Bookings</p>
            <p className="mt-1 text-xl font-extrabold text-rose-600">
              {stats.cancelledBookings ?? 0}
            </p>
          </div>
          <div className="card-surface p-4">
            <p className="text-xs text-stone-500">Reviews Written</p>
            <p className="mt-1 text-xl font-extrabold text-stone-900">{stats.totalReviews ?? 0}</p>
          </div>
        </div>
      )}

      {/* Activity Tabs */}
      <div className="card-surface overflow-hidden">
        <div className="flex flex-wrap border-b border-stone-200 bg-stone-50 px-4">
          {[
            { id: 'bookings', label: `Booking History (${bookings.length})`, icon: Briefcase },
            { id: 'payments', label: `Transactions (${payments.length})`, icon: CreditCard },
            { id: 'reviews', label: `Reviews (${reviews.length})`, icon: Star },
            { id: 'audit', label: `Audit Log (${auditLogs.length})`, icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-3 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-4">
          {activeTab === 'bookings' && (
            bookings.length === 0 ? (
              <p className="py-8 text-center text-sm text-stone-500">No bookings recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-stone-500">
                    <tr>
                      <th className="px-3 py-2">Booking ID</th>
                      <th className="px-3 py-2">Service</th>
                      <th className="px-3 py-2">Counterparty</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Amount</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {bookings.map((b) => (
                      <tr key={b._id}>
                        <td className="px-3 py-2.5 font-mono text-xs font-semibold text-teal-700">
                          {b.bookingCode || `LSF-${String(b._id).slice(-6).toUpperCase()}`}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-stone-900">
                          {b.service?.title || 'Service'}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-stone-600">
                          {user.role === 'provider'
                            ? b.customer?.name || 'Customer'
                            : b.provider?.businessName || b.provider?.user?.name || 'Provider'}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-stone-600">
                          {formatDate(b.scheduledDate)}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-stone-800">
                          {formatCurrency(b.totalAmount)}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === 'payments' && (
            payments.length === 0 ? (
              <p className="py-8 text-center text-sm text-stone-500">No transactions recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-stone-500">
                    <tr>
                      <th className="px-3 py-2">Booking</th>
                      <th className="px-3 py-2">Amount</th>
                      <th className="px-3 py-2">Method</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {payments.map((p) => (
                      <tr key={p._id}>
                        <td className="px-3 py-2.5 font-mono text-xs font-semibold text-stone-700">
                          {p.booking?.bookingCode || String(p.booking?._id || p.booking).slice(-6)}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-stone-900">
                          {formatCurrency(p.amount)}
                        </td>
                        <td className="px-3 py-2.5 text-xs uppercase text-stone-600">
                          {p.paymentMethod || 'online'}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-3 py-2.5 text-xs text-stone-600">
                          {formatDate(p.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {activeTab === 'reviews' && (
            reviews.length === 0 ? (
              <p className="py-8 text-center text-sm text-stone-500">No reviews recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((r) => (
                  <div key={r._id} className="rounded-xl border border-stone-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-stone-900">
                        {r.service?.title || r.provider?.businessName || 'Service Review'}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {r.rating}/5
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-stone-600">{r.comment}</p>
                    <p className="mt-2 text-xs text-stone-400">
                      By {r.customer?.name || 'Customer'} • {formatDate(r.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'audit' && (
            auditLogs.length === 0 ? (
              <p className="py-8 text-center text-sm text-stone-500">
                No administrative audit actions recorded for this user yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {auditLogs.map((log) => (
                  <div
                    key={log._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-teal-700" />
                      <div>
                        <p className="font-bold text-stone-900">{log.action}</p>
                        <p className="text-stone-600">{log.details}</p>
                      </div>
                    </div>
                    <div className="text-right text-stone-500">
                      <p>By {log.admin?.name || 'Admin'}</p>
                      <p>{formatDate(log.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDetails;
