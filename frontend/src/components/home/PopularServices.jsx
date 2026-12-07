import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ServiceCard from '../services/ServiceCard';

const PopularServices = ({ services = [] }) => {
  const scrollRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);

  if (!services.length) return null;

  const visibleServices = services.slice(0, 6);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || !el.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    setActiveSlide(Math.max(0, Math.min(visibleServices.length - 1, index)));
  };

  const scrollToSlide = (index) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' });
    setActiveSlide(index);
  };

  return (
    <section className="border-y border-stone-200/70 bg-stone-100/50 py-12 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between sm:mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange-600">
              Transparent Rates
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-stone-900 sm:text-3xl">
              Popular Services
            </h2>
          </div>
          <Link to="/services" className="text-sm font-semibold text-teal-700 hover:underline">
            View All →
          </Link>
        </div>

        {/* Mobile: single-card snap carousel + dots | Desktop: 2-column grid */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:pb-0"
        >
          {visibleServices.map((service) => (
            <div key={service._id} className="w-full shrink-0 snap-center md:w-auto">
              <ServiceCard service={service} />
            </div>
          ))}
        </div>

        {/* Mobile pagination dots */}
        {visibleServices.length > 1 && (
          <div className="mt-3 flex items-center justify-center gap-1.5 md:hidden">
            {visibleServices.map((service, idx) => (
              <button
                key={service._id}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Go to service ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  activeSlide === idx ? 'w-4 bg-teal-700' : 'w-1.5 bg-stone-300'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default PopularServices;
