import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import BookingStatus from '../../components/booking/BookingStatus';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatDate';
import { formatCurrency } from '../../utils/formatCurrency';

const ManageBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getBookings()
      .then((res) => setBookings(res.bookings || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading bookings..." />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-slate-900">All Platform Bookings</h1>
      <div className="card-surface overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Service</th>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Provider</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <tr key={b._id}>
                <td className="px-5 py-3 font-semibold text-slate-900">{b.service?.title}</td>
                <td className="px-5 py-3 text-slate-600">{b.customer?.name}</td>
                <td className="px-5 py-3 text-slate-600">{b.provider?.user?.name}</td>
                <td className="px-5 py-3 text-xs text-slate-500">{formatDate(b.scheduledDate)}</td>
                <td className="px-5 py-3 font-bold">{formatCurrency(b.totalAmount)}</td>
                <td className="px-5 py-3">
                  <BookingStatus status={b.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageBookings;
