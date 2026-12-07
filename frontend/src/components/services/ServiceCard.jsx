import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, BadgeCheck, Heart, Calendar } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

const CATEGORY_IMAGES = {
  electricians:
    'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80',
  plumbers:
    'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=600&q=80',
  carpenters:
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=600&q=80',
  'ac-technicians':
    'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=600&q=80',
  painters:
    'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80',
  'cleaning-professionals':
    'https://images.unsplash.com/photo-1581578731548-c64645cc6952?auto=format&fit=crop&w=600&q=80',
  'appliance-repair':
    'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=600&q=80',
  mechanics:
    'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80',
  'pest-control':
    'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&w=600&q=80',
};

const DEFAULT_SERVICE_IMG =
  'https://images.unsplash.com/photo-1581578731548-c64645cc6952?auto=format&fit=crop&w=600&q=80';

const ServiceCard = ({ service }) => {
  const [liked, setLiked] = useState(false);

  const providerName =
    service.provider?.businessName || service.provider?.user?.name || 'Verified Pro';
  const areaLabel =
    service.provider?.location?.city ||
    service.provider?.location?.area ||
    service.category?.name ||
    providerName;
  const slug = service.category?.slug || '';
  const customImage =
    service.images?.[0] && !service.images[0].includes('service-placeholder.png')
      ? service.images[0]
      : null;
  const imageUrl = customImage || CATEGORY_IMAGES[slug] || DEFAULT_SERVICE_IMG;
  const reviewCount = service.numReviews || 0;

  return (
    <div className="card-surface group relative flex w-full min-w-0 items-stretch gap-3 overflow-hidden p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md sm:gap-4 sm:p-3.5">
      {/* Left Image */}
      <Link
        to={`/services/${service._id}`}
        className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-36 sm:w-32"
      >
        <img
          src={imageUrl}
          alt={service.title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = DEFAULT_SERVICE_IMG;
          }}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      </Link>

      {/* Right Content */}
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/services/${service._id}`}
              className="flex min-w-0 items-center gap-1.5"
            >
              <h3 className="truncate text-sm font-bold text-stone-900 transition-colors group-hover:text-teal-700 sm:text-base">
                {service.title}
              </h3>
              <BadgeCheck
                className="h-4 w-4 shrink-0 fill-teal-600 text-white"
                aria-label="Verified"
              />
            </Link>

            <button
              type="button"
              onClick={() => setLiked((prev) => !prev)}
              aria-label={liked ? 'Remove from favorites' : 'Save to favorites'}
              className="shrink-0 rounded-full p-1 text-stone-400 transition-colors hover:bg-stone-100 hover:text-rose-500"
            >
              <Heart
                className={`h-4 w-4 transition-colors ${
                  liked ? 'fill-rose-500 text-rose-500' : ''
                }`}
              />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-1.5 text-xs">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-bold text-stone-800">
              {service.rating ? service.rating.toFixed(1) : 'New'}
            </span>
            <span className="text-stone-500">
              ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
            </span>
          </div>

          <p className="mt-1.5 text-sm font-extrabold text-stone-900 sm:text-base">
            {formatCurrency(service.price)}{' '}
            <span className="text-xs font-semibold text-stone-600">onwards</span>
          </p>

          <p className="mt-1 flex items-center gap-1 truncate text-xs text-stone-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-stone-400" />
            <span className="truncate">
              {service.distanceKm !== undefined && service.distanceKm !== null
                ? `${service.distanceKm} km • ${areaLabel}`
                : areaLabel}
            </span>
          </p>
        </div>

        <Link
          to={`/services/${service._id}`}
          className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
        >
          <Calendar className="h-3.5 w-3.5 text-emerald-700" />
          <span>Available Today</span>
        </Link>
      </div>
    </div>
  );
};

export default ServiceCard;
