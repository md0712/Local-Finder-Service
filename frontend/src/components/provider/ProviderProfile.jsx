import React from 'react';
import { ShieldCheck, Star, MapPin, Briefcase, Phone, CheckCircle2 } from 'lucide-react';
import { getInitials } from '../../utils/helpers';
import { formatCurrency } from '../../utils/formatCurrency';

const ProviderProfile = ({ provider }) => {
  if (!provider) return null;
  const name = provider.businessName || provider.user?.name || 'Service Provider';
  const completedJobs = provider.completedBookings || 0;
  const hasReviews = (provider.numReviews || 0) > 0 && Number(provider.rating) > 0;

  return (
    <div className="card-surface p-5 sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center sm:gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-lg font-bold text-white shadow-sm sm:h-16 sm:w-16 sm:text-xl">
            {getInitials(name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold leading-tight text-stone-900 sm:text-2xl">
                {name}
              </h1>
              {provider.verificationStatus === 'approved' && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-stone-500">{provider.user?.name}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-500">
              {hasReviews ? (
                <span className="flex items-center gap-1 font-semibold text-amber-600">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {Number(provider.rating).toFixed(1)} ({provider.numReviews}{' '}
                  {provider.numReviews === 1 ? 'review' : 'reviews'})
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
                  New Provider
                </span>
              )}
              <span className="flex items-center gap-1 font-semibold text-stone-700">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                {completedJobs} completed {completedJobs === 1 ? 'job' : 'jobs'}
              </span>
              <span className="flex items-center gap-1">
                <Briefcase className="h-4 w-4" /> {provider.experienceYears || 0} yrs experience
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {provider.address?.city || 'Local Area'} (
                {provider.serviceRadiusKm || 15} km radius)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-[#FAF9F6] px-4 py-3 sm:block sm:shrink-0 sm:px-5 sm:text-right">
          <div>
            <p className="text-xs text-stone-500">Hourly Rate</p>
            <p className="text-xl font-extrabold text-stone-900">
              {formatCurrency(provider.hourlyRate)}/hr
            </p>
          </div>
          {provider.user?.phone && (
            <p className="flex items-center gap-1 text-xs text-stone-600 sm:mt-1 sm:justify-end">
              <Phone className="h-3.5 w-3.5 text-teal-700" /> {provider.user.phone}
            </p>
          )}
        </div>
      </div>

      {provider.bio && <p className="mt-5 text-sm leading-relaxed text-stone-600">{provider.bio}</p>}

      {provider.skills?.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {provider.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-xl bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800"
            >
              {skill}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProviderProfile;
