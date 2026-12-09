import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Calendar, Clock, MapPin, MessageSquare } from 'lucide-react';
import BookingStatus from '../components/booking/BookingStatus';
import ReviewForm from '../components/reviews/ReviewForm';
import Loader from '../components/common/Loader';
import Button from '../components/common/Button';
import { bookingService } from '../services/bookingService';
import { formatDate } from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';
import { getErrorMessage } from '../utils/helpers';
import { useAuth } from '../hooks/useAuth';

const BookingDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const loadBooking = async () => {
    try {
      const res = await bookingService.getBookingById(id);
      setBooking(res.booking);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooking();
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await bookingService.cancelBooking(id, 'Cancelled by customer');
      setBooking(res.booking);
      toast.success('Booking cancelled');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmCompletion = async () => {
    try {
      const res = await bookingService.updateStatus(id, {
        status: 'Completed',
        customerConfirmedCompletion: true,
      });
      setBooking(res.booking);
      toast.success('Service completion confirmed!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Loader fullScreen text="Loading booking details..." />;
  if (!booking) return <div className="py-16 text-center text-slate-500">Booking not found.</div>;

  const isCustomer = user?.role === 'customer';
  const peerId = isCustomer ? booking.provider?.user?._id : booking.customer?._id;
  const bookingCode = booking.bookingCode || `LSF-${String(booking._id).slice(-6).toUpperCase()}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="card-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-teal-700">Booking ID: {bookingCode}</p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {booking.service?.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Assigned Provider:{' '}
              <span className="font-semibold text-slate-700">
                {booking.provider?.businessName || booking.provider?.user?.name}
              </span>
              {booking.provider?.user?.name && booking.provider?.businessName
                ? ` (${booking.provider.user.name})`
                : ''}
              {booking.provider?.user?.phone ? ` • ${booking.provider.user.phone}` : ''}
            </p>
          </div>
          <BookingStatus status={booking.status} />
        </div>

        <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
          <div className="flex items-center gap-2 text-slate-700">
            <Calendar className="h-4 w-4 text-blue-600" /> {formatDate(booking.scheduledDate)}
          </div>
          <div className="flex items-center gap-2 text-slate-700">
            <Clock className="h-4 w-4 text-blue-600" /> {booking.timeSlot}
          </div>
          <div className="flex items-center gap-2 text-slate-700">
            <MapPin className="h-4 w-4 text-blue-600" />
            {booking.serviceAddress?.street}, {booking.serviceAddress?.city}
          </div>
        </div>

        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Problem Description
          </h3>
          <p className="mt-1.5 text-sm text-slate-700">{booking.problemDescription}</p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <div>
            <p className="text-xs text-slate-400">Total Amount</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(booking.totalAmount)}
              <span className="ml-2 text-xs font-semibold capitalize text-slate-500">
                ({booking.paymentStatus})
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {peerId && (
              <Link
                to={`/chat?bookingId=${booking._id}`}
                className="btn-secondary text-xs"
              >
                <MessageSquare className="h-4 w-4 text-teal-700" />
                {isCustomer ? 'Message Provider' : 'Message Customer'}
              </Link>
            )}

            {isCustomer && booking.paymentStatus === 'unpaid' && !['Cancelled', 'Rejected'].includes(booking.status) && (
              <Link to={`/payment/${booking._id}`} className="btn-primary text-xs">
                Proceed to Payment
              </Link>
            )}

            {isCustomer && booking.status === 'Completed' && !booking.customerConfirmedCompletion && (
              <Button onClick={handleConfirmCompletion} size="sm">
                Confirm Completion
              </Button>
            )}

            {!['Completed', 'Cancelled', 'Rejected'].includes(booking.status) && (
              <Button variant="danger" size="sm" loading={cancelling} onClick={handleCancel}>
                Cancel Booking
              </Button>
            )}
          </div>
        </div>
      </div>

      {isCustomer && booking.status === 'Completed' && (
        <ReviewForm bookingId={booking._id} onSuccess={() => loadBooking()} />
      )}
    </div>
  );
};

export default BookingDetails;
