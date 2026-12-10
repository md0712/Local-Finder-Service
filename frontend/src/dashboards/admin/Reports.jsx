import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import { formatCurrency } from '../../utils/formatCurrency';

const Reports = () => {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getReports()
      .then((res) => setReports(res.reports))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Generating reports..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Analytics & Reports</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">Bookings by Category</h2>
          {(reports?.bookingsByCategory || []).length === 0 ? (
            <p className="text-sm text-slate-400">No category booking data yet.</p>
          ) : (
            <div className="space-y-3">
              {reports.bookingsByCategory.map((item) => (
                <div key={item._id} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">{item._id}</span>
                  <span className="font-bold text-slate-900">
                    {item.bookings} bookings ({formatCurrency(item.revenue)})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">Top Performing Providers</h2>
          {(reports?.topProviders || []).length === 0 ? (
            <p className="text-sm text-slate-400">No provider data yet.</p>
          ) : (
            <div className="space-y-3">
              {reports.topProviders.map((p) => (
                <div key={p._id} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">
                    {p.businessName || p.user?.name}
                  </span>
                  <span className="text-xs font-semibold text-blue-600">
                    {p.completedBookings} jobs • {p.rating?.toFixed(1) || '0.0'}★
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;
