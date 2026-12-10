import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  Calendar,
  KeyRound,
  Lock,
  Monitor,
  AlertTriangle,
  Activity,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatDate';
import { getErrorMessage, getInitials } from '../../utils/helpers';

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  booking_manager: 'Booking Manager',
  provider_manager: 'Provider Manager',
  customer_support: 'Customer Support',
  finance_manager: 'Finance Manager',
};

const AdminDetails = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getAdminById(id);
      setData(res);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const toggleVerification = async (field, currentVal) => {
    try {
      await adminService.updateAdmin(id, { [field]: !currentVal });
      toast.success('Verification status updated');
      loadAdmin();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Loader text="Loading admin verification profile..." />;
  if (!data?.admin) {
    return <div className="py-16 text-center text-sm text-stone-500">Admin not found.</div>;
  }

  const { admin, activityLogs = [] } = data;
  const hasCustomAvatar = admin.avatar && !admin.avatar.includes('default-avatar.png');
  const status = admin.accountStatus || (admin.isActive ? 'active' : 'suspended');

  const VerifyBadge = ({ label, verified, onToggle }) => (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
        verified
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
      }`}
    >
      {verified ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
      {label}: {verified ? 'Verified' : 'Unverified'}
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/admins"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Manage Admins
        </Link>
        <span className="rounded-full bg-stone-100 px-3 py-1 font-mono text-xs font-semibold text-stone-700">
          {admin.adminCode}
        </span>
      </div>

      {/* Personal Details */}
      <div className="card-surface p-6">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-teal-700">
          Personal Details
        </p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            {hasCustomAvatar ? (
              <img
                src={admin.avatar}
                alt={admin.name}
                className="h-16 w-16 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-xl font-extrabold text-white">
                {getInitials(admin.name)}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold text-stone-900">{admin.name}</h1>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                  {ROLE_LABELS[admin.adminRole] || admin.adminRole}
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
                  <Mail className="h-3.5 w-3.5 text-teal-700" /> {admin.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-teal-700" /> {admin.phone || 'Not provided'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-teal-700" />{' '}
                  {admin.address?.city || 'Not provided'}
                  {admin.address?.state ? `, ${admin.address.state}` : ''}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Account Details & Verification */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface space-y-4 p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-stone-800">
              Account & Verification Details
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-stone-500">Admin Username</p>
              <p className="mt-0.5 font-bold text-stone-900">@{admin.adminUsername || 'admin'}</p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-stone-500">Department</p>
              <p className="mt-0.5 font-bold text-stone-900">{admin.department || 'Operations'}</p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-stone-500">Account Created</p>
              <p className="mt-0.5 font-bold text-stone-900">{formatDate(admin.createdAt)}</p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-stone-500">Assigned Role</p>
              <p className="mt-0.5 font-bold text-teal-800">
                {ROLE_LABELS[admin.adminRole] || admin.adminRole}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <VerifyBadge
              label="Email"
              verified={Boolean(admin.isEmailVerified)}
              onToggle={() => toggleVerification('isEmailVerified', admin.isEmailVerified)}
            />
            <VerifyBadge
              label="Mobile"
              verified={Boolean(admin.isMobileVerified)}
              onToggle={() => toggleVerification('isMobileVerified', admin.isMobileVerified)}
            />
            <VerifyBadge
              label="2FA"
              verified={Boolean(admin.twoFactorEnabled)}
              onToggle={() => toggleVerification('twoFactorEnabled', admin.twoFactorEnabled)}
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-stone-500">Assigned Permissions</p>
            <div className="flex flex-wrap gap-1.5">
              {(admin.permissions || []).map((perm) => (
                <span
                  key={perm}
                  className="rounded-lg bg-teal-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-teal-800"
                >
                  {perm}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Security Details */}
        <div className="card-surface space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-stone-800">
              Security Details
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-stone-500">Last Login Date & Time</p>
              <p className="mt-0.5 font-bold text-stone-900">
                {admin.lastLoginAt ? formatDate(admin.lastLoginAt) : 'Never'}
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-stone-500">Last Login IP</p>
              <p className="mt-0.5 font-mono font-bold text-stone-900">
                {admin.lastLoginIp || '—'}
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-stone-500">Failed Login Attempts</p>
              <p className="mt-0.5 font-bold text-rose-700">{admin.failedLoginAttempts || 0}</p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-stone-500">Password Last Changed</p>
              <p className="mt-0.5 font-bold text-stone-900">
                {admin.passwordChangedAt ? formatDate(admin.passwordChangedAt) : formatDate(admin.createdAt)}
              </p>
            </div>
          </div>

          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-stone-600">
              <Monitor className="h-3.5 w-3.5 text-teal-700" /> Active Sessions (
              {(admin.activeSessions || []).length})
            </p>
            {(admin.activeSessions || []).length === 0 ? (
              <p className="text-xs text-stone-400">No active sessions recorded.</p>
            ) : (
              <div className="space-y-1.5">
                {admin.activeSessions.slice(0, 3).map((s, i) => (
                  <div
                    key={s.sessionId || i}
                    className="flex items-center justify-between rounded-lg border border-stone-100 bg-stone-50 px-3 py-2 text-[11px]"
                  >
                    <span className="truncate font-medium text-stone-800">{s.device}</span>
                    <span className="ml-2 shrink-0 font-mono text-stone-500">{s.ip}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-stone-600">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> Security Alerts (
              {(admin.securityAlerts || []).length})
            </p>
            {(admin.securityAlerts || []).length === 0 ? (
              <p className="text-xs text-stone-400">No security alerts.</p>
            ) : (
              <div className="space-y-1.5">
                {admin.securityAlerts.slice(0, 3).map((al, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900"
                  >
                    <p className="font-bold">{al.title}</p>
                    <p>{al.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Login History */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center gap-2 border-b border-stone-200 bg-stone-50 px-5 py-3">
          <KeyRound className="h-4 w-4 text-teal-700" />
          <h2 className="text-sm font-extrabold text-stone-900">Recent Login History</h2>
        </div>
        {(admin.loginHistory || []).length === 0 ? (
          <p className="py-6 text-center text-xs text-stone-500">No login events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-100 text-[11px] uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-2.5">Date & Time</th>
                  <th className="px-4 py-2.5">IP Address</th>
                  <th className="px-4 py-2.5">Device</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {admin.loginHistory.map((h, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2.5 text-stone-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-stone-400" />
                        {formatDate(h.createdAt)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-stone-700">{h.ip || '—'}</td>
                    <td className="px-4 py-2.5 text-stone-600">{h.device || '—'}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold capitalize ${
                          h.status === 'failed'
                            ? 'bg-rose-50 text-rose-700'
                            : h.suspicious
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {h.suspicious ? `${h.status} (suspicious)` : h.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Activity Log */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center gap-2 border-b border-stone-200 bg-stone-50 px-5 py-3">
          <Activity className="h-4 w-4 text-teal-700" />
          <h2 className="text-sm font-extrabold text-stone-900">Admin Activity Log</h2>
        </div>
        {activityLogs.length === 0 ? (
          <p className="py-6 text-center text-xs text-stone-500">No activity recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-100 text-[11px] uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5">Date & Time</th>
                  <th className="px-4 py-2.5">IP Address</th>
                  <th className="px-4 py-2.5">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {activityLogs.map((log) => (
                  <tr key={log._id}>
                    <td className="px-4 py-2.5 font-mono font-bold text-teal-800">{log.action}</td>
                    <td className="px-4 py-2.5 text-stone-700">{log.details}</td>
                    <td className="px-4 py-2.5 text-stone-500">{formatDate(log.createdAt)}</td>
                    <td className="px-4 py-2.5 font-mono text-stone-600">{log.ipAddress || '—'}</td>
                    <td className="px-4 py-2.5">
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
    </div>
  );
};

export default AdminDetails;
