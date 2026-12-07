import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

const ServiceDetailsCard = ({ service }) => {
  if (!service) return null;

  return (
    <div className="card-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-full bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
          {service.category?.name}
        </span>
        <span className="flex items-center gap-1.5 text-sm font-semibold text-amber-600">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          {service.rating ? service.rating.toFixed(1) : 'New'} ({service.numReviews || 0} reviews)
        </span>
      </div>

      <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">{service.title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{service.description}</p>

      <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3">
        <div>
          <p className="text-xs text-slate-500">Price</p>
          <p className="text-xl font-extrabold text-slate-900">{formatCurrency(service.price)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Estimated Duration</p>
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800 mt-1">
            <Clock className="h-4 w-4 text-blue-600" /> {service.durationMinutes} mins
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Quality Guarantee</p>
          <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-700 mt-1">
            <ShieldCheck className="h-4 w-4" /> Verified Provider
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link to={`/book/${service._id}`} className="btn-primary">
          Book This Service <ArrowRight className="h-4 w-4" />
        </Link>
        {service.provider?._id && (
          <Link to={`/providers/${service.provider._id}`} className="btn-secondary">
            View Provider Profile
          </Link>
        )}
      </div>
    </div>
  );
};

export default ServiceDetailsCard;
