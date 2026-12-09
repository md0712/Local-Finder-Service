import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, ShieldCheck, Calendar, Wrench, Eye, Bookmark, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getInitials } from '../../utils/helpers';

const ProviderCard = ({ provider, viewMode = 'list' }) => {
  const [saved, setSaved] = useState(false);

  const name = provider.businessName || provider.user?.name || 'Service Provider';
  const cityLabel = provider.address?.city || provider.user?.name || '';
  const completedJobs = provider.completedBookings || 0;
  const hasReviews = (provider.numReviews || 0) > 0 && Number(provider.rating) > 0;

  const handleToggleSave = () => {
    setSaved((prev) => {
      const next = !prev;
      toast.success(next ? `Saved ${name}` : `Removed ${name} from saved`);
      return next;
    });
  };

  const isGrid = viewMode === 'grid';

  return (
    <div
      className={`card-surface flex gap-4 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md sm:p-5 ${
        isGrid
          ? 'flex-col justify-between'
          : 'flex-col sm:flex-row sm:items-center sm:justify-between'
      }`}
    >
      {/* Left: Initials Badge + Info */}
      <div
        className={`flex min-w-0 flex-1 gap-3.5 sm:gap-4 ${
          isGrid ? 'flex-col' : 'flex-row items-start sm:items-center'
        }`}
      >
        <Link
          to={`/providers/${provider._id}`}
          className={`flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50/70 transition-transform hover:scale-105 ${
            isGrid ? 'h-16 w-16 sm:h-20 sm:w-20' : 'h-16 w-16 sm:h-24 sm:w-24'
          }`}
        >
          <div
            className={`flex items-center justify-center rounded-2xl bg-gradient-to-br from-teal-700 to-teal-900 font-extrabold text-white shadow-sm ${
              isGrid ? 'h-12 w-12 text-lg sm:h-14 sm:w-14 sm:text-xl' : 'h-12 w-12 text-lg sm:h-16 sm:w-16 sm:text-2xl'
            }`}
          >
            {getInitials(name)}
          </div>
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <Link
                to={`/providers/${provider._id}`}
                className="text-base font-extrabold text-stone-900 transition-colors hover:text-teal-700 sm:text-lg"
              >
                {name}
              </Link>
              {cityLabel && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500">
                  <MapPin className="h-3.5 w-3.5 text-teal-700" />
                  {cityLabel}
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-700">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-700" />
              {completedJobs} completed {completedJobs === 1 ? 'job' : 'jobs'}
            </span>
          </div>

          {provider.bio && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-600 sm:text-sm">
              {provider.bio}
            </p>
          )}

          {provider.skills?.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {provider.skills.slice(0, 3).map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 rounded-full bg-teal-50/90 px-3 py-1 text-xs font-medium text-teal-900"
                >
                  <Wrench className="h-3 w-3 text-teal-700" />
                  {skill}
                </span>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-stone-600">
            {hasReviews ? (
              <span className="inline-flex items-center gap-1 font-semibold text-stone-800">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(provider.rating).toFixed(1)}
                <span className="font-normal text-stone-500">
                  ({provider.numReviews} {provider.numReviews === 1 ? 'review' : 'reviews'})
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
                New Provider
              </span>
            )}
            <span className="text-stone-300">|</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-stone-400" />
              {provider.experienceYears || 0} yrs exp
            </span>
            {provider.distanceKm !== undefined && provider.distanceKm !== null && (
              <>
                <span className="text-stone-300">|</span>
                <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                  <MapPin className="h-3.5 w-3.5" /> {provider.distanceKm} km
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right: Verified Badge + View Profile + Save */}
      <div
        className={`flex gap-2.5 border-t border-stone-100 pt-3 ${
          isGrid
            ? 'flex-wrap items-center justify-between'
            : 'flex-row flex-wrap items-center justify-between sm:shrink-0 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:pt-0'
        }`}
      >
        {provider.verificationStatus === 'approved' ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Verified
          </span>
        ) : (
          <span />
        )}

        <div
          className={`flex gap-2 ${
            isGrid ? 'w-full items-center' : 'items-center sm:w-40 sm:flex-col'
          }`}
        >
          <Link
            to={`/providers/${provider._id}`}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-teal-700 to-teal-800 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-teal-800 hover:to-teal-900 active:scale-[0.98] sm:w-full sm:text-sm"
          >
            <Eye className="h-4 w-4" />
            <span>View Profile →</span>
          </Link>

          <button
            type="button"
            onClick={handleToggleSave}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all active:scale-[0.98] sm:w-full ${
              saved
                ? 'border-teal-300 bg-teal-50 text-teal-800'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-teal-700 text-teal-700' : ''}`} />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProviderCard;
