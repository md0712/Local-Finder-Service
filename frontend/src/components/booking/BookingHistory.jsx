import React from 'react';
import { CalendarX } from 'lucide-react';
import BookingCard from './BookingCard';

const BookingHistory = ({ bookings = [] }) => {
  if (!bookings.length) {
    return (
      <div className="card-surface flex flex-col items-center justify-center py-12 text-center">
        <CalendarX className="mb-3 h-10 w-10 text-slate-300" />
        <h3 className="text-base font-bold text-slate-700">No bookings yet</h3>
        <p className="mt-1 text-sm text-slate-400">Your scheduled service bookings will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((b) => (
        <BookingCard key={b._id} booking={b} />
      ))}
    </div>
  );
};

export default BookingHistory;
