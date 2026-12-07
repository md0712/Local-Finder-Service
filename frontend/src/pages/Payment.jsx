import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck, CreditCard } from 'lucide-react';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import Loader from '../components/common/Loader';
import Button from '../components/common/Button';
import { formatCurrency } from '../utils/formatCurrency';
import { getErrorMessage } from '../utils/helpers';

const Payment = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    bookingService
      .getBookingById(bookingId)
      .then((res) => setBooking(res.booking))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [bookingId]);

  const handlePay = async () => {
    setProcessing(true);
    try {
      const orderData = await paymentService.createOrder(bookingId);

      if (orderData.isDevFallback || !window.Razorpay) {
        await paymentService.verifyPayment({
          razorpayOrderId: orderData.order.id,
          razorpayPaymentId: `pay_dev_${Date.now()}`,
          razorpaySignature: 'dev_verified',
        });
        toast.success('Payment verified! (Development Mode)');
        navigate(`/bookings/${bookingId}`);
        return;
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: 'Local Service Finder',
        description: booking?.service?.title || 'Service Payment',
        order_id: orderData.order.id,
        handler: async (response) => {
          await paymentService.verifyPayment({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          toast.success('Payment successful!');
          navigate(`/bookings/${bookingId}`);
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <Loader fullScreen text="Loading checkout..." />;
  if (!booking) return <div className="py-16 text-center text-slate-500">Booking not found.</div>;

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="card-surface p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <CreditCard className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Complete Payment</h1>
            <p className="text-xs text-slate-500">Booking #{booking._id}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Service</span>
            <span className="font-semibold text-slate-900">{booking.service?.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Provider</span>
            <span className="font-semibold text-slate-900">
              {booking.provider?.businessName || booking.provider?.user?.name}
            </span>
          </div>
          <hr className="border-slate-200" />
          <div className="flex justify-between text-base font-extrabold text-slate-900">
            <span>Total Payable</span>
            <span>{formatCurrency(booking.totalAmount)}</span>
          </div>
        </div>

        <Button
          onClick={handlePay}
          loading={processing}
          disabled={booking.paymentStatus === 'paid'}
          className="w-full"
        >
          {booking.paymentStatus === 'paid' ? 'Already Paid' : `Pay ${formatCurrency(booking.totalAmount)}`}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-600" /> Secured with backend signature verification
        </p>
      </div>
    </div>
  );
};

export default Payment;
