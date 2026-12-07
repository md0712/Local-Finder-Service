import React, { useEffect } from 'react';
import { CalendarCheck, Clock, CheckCircle2, Wallet, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useBookings } from '../../hooks/useBookings';
import { formatCurrency } from '../../utils/formatCurrency';
import BookingStatus from '../../components/booking/BookingStatus';
import { formatDate } from '../../utils/formatDate';
import { Link } from 'react-router-dom';

const ProviderDashboard = () => {
  const { user, providerProfile } = useAuth();
  const { bookings, fetchBookings } = useBookings();

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const acceptedCount = bookings.filter((b) => ['Accepted', 'Confirmed', 'In Progress'].includes(b.status)).length;
  const completedCount = bookings.filter((b) => b.status === 'Completed').length;

  const stats = [
    { label: 'Total Bookings', value: bookings.length, icon: CalendarCheck, color: 'text-blue-600 bg-blue-50' },
    { label: 'Pending Requests', value: pendingCount, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'Active / Accepted', value: acceptedCount, icon: CheckCircle2, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Total Earnings', value: formatCurrency(providerProfile?.totalEarnings || 0), icon: Wallet, color: 'text-emerald-600 bg-emerald-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {providerProfile?.businessName || user?.name}
        </h1>
        <p className="text-sm text-slate-500">
          Completed jobs: {completedCount} • Rating: {providerProfile?.rating?.toFixed(1) || 'New'}
        </p>
      </div>

      {providerProfile && providerProfile.verificationStatus !== 'approved' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">
              Verification Status: {providerProfile.verificationStatus.toUpperCase()}
            </p>
            <p className="text-xs mt-0.5">
              Your profile must be approved by an administrator before you can publish services and receive bookings.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card-surface flex items-center gap-3 p-3.5 sm:gap-4 sm:p-4">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${s.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-stone-500 sm:text-xs">{s.label}</p>
                <p className="text-lg font-extrabold text-stone-900 sm:text-xl">{s.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Booking Requests</h2>
          <Link to="/provider/bookings" className="text-xs font-semibold text-blue-600 hover:underline">
            Manage All →
          </Link>
        </div>

        {bookings.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">No bookings yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {bookings.slice(0, 5).map((b) => (
              <div key={b._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{b.service?.title}</p>
                  <p className="text-xs text-slate-500">
                    {b.customer?.name} • {formatDate(b.scheduledDate)} ({b.timeSlot})
                  </p>
                </div>
                <BookingStatus status={b.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProviderDashboard;
