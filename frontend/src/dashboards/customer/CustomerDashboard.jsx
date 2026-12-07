import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useBookings } from '../../hooks/useBookings';
import BookingHistory from '../../components/booking/BookingHistory';
import Loader from '../../components/common/Loader';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const { bookings, loading, fetchBookings } = useBookings();

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const pending = bookings.filter((b) => ['Pending', 'Accepted', 'Confirmed', 'In Progress'].includes(b.status)).length;
  const completed = bookings.filter((b) => b.status === 'Completed').length;
  const cancelled = bookings.filter((b) => b.status === 'Cancelled').length;

  const stats = [
    { label: 'Total Bookings', value: bookings.length, icon: CalendarCheck, color: 'text-blue-600 bg-blue-50' },
    { label: 'Active / Pending', value: pending, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'Completed', value: completed, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Cancelled', value: cancelled, icon: XCircle, color: 'text-rose-600 bg-rose-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-500">Track your bookings and manage your profile.</p>
        </div>
        <Link to="/services" className="btn-primary text-xs">
          Book New Service
        </Link>
      </div>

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

      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Recent Bookings</h2>
        {loading ? <Loader text="Loading bookings..." /> : <BookingHistory bookings={bookings.slice(0, 5)} />}
      </div>
    </div>
  );
};

export default CustomerDashboard;
