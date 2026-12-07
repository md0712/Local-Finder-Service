import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import BookingForm from '../components/booking/BookingForm';
import Loader from '../components/common/Loader';
import { serviceService } from '../services/serviceService';
import { formatCurrency } from '../utils/formatCurrency';

const BookingPage = () => {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    serviceService
      .getServiceById(serviceId)
      .then((res) => setService(res.service))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [serviceId]);

  if (loading) return <Loader fullScreen text="Preparing booking..." />;
  if (!service) return <div className="py-16 text-center text-slate-500">Service not found.</div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 card-surface flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="text-xs font-semibold text-blue-600">{service.category?.name}</p>
          <h1 className="text-xl font-extrabold text-slate-900">{service.title}</h1>
          <p className="text-xs text-slate-500">
            Provider: {service.provider?.businessName || service.provider?.user?.name}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Total Amount</p>
          <p className="text-2xl font-extrabold text-slate-900">{formatCurrency(service.price)}</p>
        </div>
      </div>

      <BookingForm
        service={service}
        onSuccess={(booking) => navigate(`/bookings/${booking._id}`)}
      />
    </div>
  );
};

export default BookingPage;
