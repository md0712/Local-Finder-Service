import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin } from 'lucide-react';
import BookingStatus from './BookingStatus';
import { formatDate } from '../../utils/formatDate';
import { formatCurrency } from '../../utils/formatCurrency';

const BookingCard = ({ booking }) => {
  return (
    <div className="card-surface p-5 transition hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            {booking.service?.title || 'Service Booking'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Provider: {booking.provider?.businessName || booking.provider?.user?.name}
          </p>
        </div>
        <BookingStatus status={booking.status} />
      </div>

      <div className="mt-4 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
        <span className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-blue-600" /> {formatDate(booking.scheduledDate)}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-blue-600" /> {booking.timeSlot}
        </span>
        <span className="flex items-center gap-1.5 truncate">
          <MapPin className="h-3.5 w-3.5 text-blue-600" /> {booking.serviceAddress?.city}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <span className="text-sm font-extrabold text-slate-900">
            {formatCurrency(booking.totalAmount)}
          </span>
          <span className="ml-2 text-xs font-medium capitalize text-slate-500">
            ({booking.paymentStatus})
          </span>
        </div>

        <div className="flex items-center gap-2">
          {booking.paymentStatus === 'unpaid' && ['Accepted', 'Confirmed', 'Pending'].includes(booking.status) && (
            <Link to={`/payment/${booking._id}`} className="btn-primary px-3.5 py-1.5 text-xs">
              Pay Now
            </Link>
          )}
          <Link to={`/bookings/${booking._id}`} className="btn-secondary px-3.5 py-1.5 text-xs">
            Details
          </Link>
        </div>
      </div>
    </div>
  );
};

export default BookingCard;
