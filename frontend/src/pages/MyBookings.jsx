import React, { useEffect, useState } from 'react';
import BookingHistory from '../components/booking/BookingHistory';
import Loader from '../components/common/Loader';
import { useBookings } from '../hooks/useBookings';
import { BOOKING_STATUSES } from '../utils/constants';

const MyBookings = () => {
  const { bookings, loading, fetchBookings } = useBookings();
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    fetchBookings(statusFilter === 'All' ? undefined : statusFilter);
  }, [fetchBookings, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900">My Bookings</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="All">All Statuses</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? <Loader text="Loading bookings..." /> : <BookingHistory bookings={bookings} />}
    </div>
  );
};

export default MyBookings;
