import React, { useEffect, useState } from 'react';
import { Users, ShieldCheck, Wrench, CalendarCheck, Wallet, Clock } from 'lucide-react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import BookingStatus from '../../components/booking/BookingStatus';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboard()
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading admin metrics..." />;

  const s = data?.stats || {};
  const cards = [
    { label: 'Total Customers', value: s.totalCustomers || 0, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Total Providers', value: s.totalProviders || 0, icon: ShieldCheck, color: 'text-violet-600 bg-violet-50' },
    { label: 'Pending Approvals', value: s.pendingProviders || 0, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'Total Services', value: s.totalServices || 0, icon: Wrench, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Total Bookings', value: s.totalBookings || 0, icon: CalendarCheck, color: 'text-cyan-600 bg-cyan-50' },
    { label: 'Total Revenue', value: formatCurrency(s.totalRevenue || 0), icon: Wallet, color: 'text-emerald-600 bg-emerald-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
        <p className="text-sm text-slate-500">Platform overview, approvals, and revenue analytics.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card-surface flex items-center gap-3 p-3.5 sm:gap-4 sm:p-5">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${c.color}`}>
                <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-stone-500 sm:text-xs">{c.label}</p>
                <p className="text-lg font-extrabold text-stone-900 sm:text-2xl">{c.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card-surface p-5">
        <h2 className="mb-4 text-base font-bold text-slate-900">Recent Bookings</h2>
        <div className="divide-y divide-slate-100">
          {(data?.recentBookings || []).map((b) => (
            <div key={b._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-bold text-slate-900">{b.service?.title}</p>
                <p className="text-xs text-slate-500">
                  {b.customer?.name} → {b.provider?.user?.name} • {formatDate(b.createdAt)}
                </p>
              </div>
              <BookingStatus status={b.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
