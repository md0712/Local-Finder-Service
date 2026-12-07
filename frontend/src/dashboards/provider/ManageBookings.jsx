import React, { useEffect } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { useBookings } from '../../hooks/useBookings';
import { bookingService } from '../../services/bookingService';
import BookingStatus from '../../components/booking/BookingStatus';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatDate';
import { formatCurrency } from '../../utils/formatCurrency';
import { getErrorMessage } from '../../utils/helpers';

const ManageBookings = () => {
  const { bookings, loading, fetchBookings } = useBookings();

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleStatus = async (id, status) => {
    try {
      await bookingService.updateStatus(id, { status });
      toast.success(`Booking marked as ${status}`);
      fetchBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Loader text="Loading bookings..." />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-slate-900">Manage Bookings</h1>

      {bookings.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          No booking requests received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="card-surface p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{b.service?.title}</h3>
                  <p className="text-xs text-slate-500">
                    Customer: {b.customer?.name} ({b.customer?.phone})
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(b.scheduledDate)} • {b.timeSlot} • {b.serviceAddress?.street},{' '}
                    {b.serviceAddress?.city}
                  </p>
                </div>
                <div className="text-right">
                  <BookingStatus status={b.status} />
                  <p className="mt-1 text-sm font-extrabold text-slate-900">
                    {formatCurrency(b.totalAmount)}
                  </p>
                </div>
              </div>

              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                {b.problemDescription}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {b.status === 'Pending' && (
                  <>
                    <button
                      onClick={() => handleStatus(b._id, 'Accepted')}
                      className="btn-primary px-3.5 py-1.5 text-xs"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleStatus(b._id, 'Rejected')}
                      className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Reject
                    </button>
                  </>
                )}

                {['Accepted', 'Confirmed'].includes(b.status) && (
                  <button
                    onClick={() => handleStatus(b._id, 'In Progress')}
                    className="btn-primary px-3.5 py-1.5 text-xs"
                  >
                    Start Service
                  </button>
                )}

                {b.status === 'In Progress' && (
                  <button
                    onClick={() => handleStatus(b._id, 'Completed')}
                    className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Mark Completed
                  </button>
                )}

                {b.customer?._id && (
                  <Link to={`/chat?peer=${b.customer._id}`} className="btn-secondary px-3.5 py-1.5 text-xs">
                    Chat Customer
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageBookings;
