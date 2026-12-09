import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Star, LayoutGrid, List, ChevronLeft, ChevronRight } from 'lucide-react';
import HeroSection from '../components/home/HeroSection';
import CategorySection from '../components/home/CategorySection';
import PopularServices from '../components/home/PopularServices';
import HowItWorks from '../components/home/HowItWorks';
import ProviderCard from '../components/services/ProviderCard';
import { serviceService } from '../services/serviceService';
import { providerService } from '../services/providerService';
import { CardSkeleton } from '../components/common/Loader';

const PROVIDERS_PER_PAGE = 3;

const Home = () => {
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list');
  const [sortBy, setSortBy] = useState('rating');
  const [providerPage, setProviderPage] = useState(1);
  const [activeProviderSlide, setActiveProviderSlide] = useState(0);
  const providerScrollRef = useRef(null);

  useEffect(() => {
    const loadHomeData = async () => {
      const [catRes, srvRes, provRes] = await Promise.allSettled([
        serviceService.getCategories(),
        serviceService.getServices({ limit: 6 }),
        providerService.getProviders({ limit: 12 }),
      ]);
      if (catRes.status === 'fulfilled') setCategories(catRes.value.categories || []);
      if (srvRes.status === 'fulfilled') setServices(srvRes.value.services || []);
      if (provRes.status === 'fulfilled') setProviders(provRes.value.providers || []);
      setLoading(false);
    };
    loadHomeData();
  }, []);

  const sortedProviders = useMemo(() => {
    const list = [...providers];
    if (sortBy === 'rating') {
      list.sort(
        (a, b) =>
          (b.rating || 0) - (a.rating || 0) ||
          (b.completedBookings || 0) - (a.completedBookings || 0)
      );
    } else if (sortBy === 'completedBookings') {
      list.sort(
        (a, b) =>
          (b.completedBookings || 0) - (a.completedBookings || 0) ||
          (b.rating || 0) - (a.rating || 0)
      );
    } else if (sortBy === 'experience') {
      list.sort((a, b) => (b.experienceYears || 0) - (a.experienceYears || 0));
    }
    return list;
  }, [providers, sortBy]);

  const totalProviderPages = Math.max(1, Math.ceil(sortedProviders.length / PROVIDERS_PER_PAGE));
  const paginatedProviders = useMemo(() => {
    const start = (providerPage - 1) * PROVIDERS_PER_PAGE;
    return sortedProviders.slice(start, start + PROVIDERS_PER_PAGE);
  }, [sortedProviders, providerPage]);

  return (
    <div>
      <HeroSection />
      <CategorySection categories={categories} />

      {loading ? (
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <CardSkeleton count={3} />
        </div>
      ) : (
        <PopularServices services={services} />
      )}

      {providers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-start justify-between gap-3 sm:mb-8 sm:items-end">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                <Star className="h-3.5 w-3.5 fill-teal-600 text-teal-600" /> Top Rated
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-stone-900 sm:mt-2.5 sm:text-3xl">
                Available Workers & Providers
              </h2>
              <p className="mt-1 text-xs text-stone-500 sm:text-sm">
                Skilled professionals, ready to help with your needs
              </p>
            </div>
            <Link
              to="/services"
              className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 sm:mt-0 sm:px-4 sm:py-2"
            >
              Browse all →
            </Link>
          </div>
          {/* Mobile: sort + single-card swipe carousel + pagination dots */}
          <div className="md:hidden">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-stone-500">
                {sortedProviders.length} providers
              </span>
              <select
                aria-label="Sort providers mobile"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setActiveProviderSlide(0);
                  if (providerScrollRef.current) providerScrollRef.current.scrollLeft = 0;
                }}
                className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 shadow-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="rating">Sort by: Highest Rated</option>
                <option value="completedBookings">Sort by: Most Completed Jobs</option>
                <option value="experience">Sort by: Most Experienced</option>
              </select>
            </div>
            <div
              ref={providerScrollRef}
              onScroll={() => {
                const el = providerScrollRef.current;
                if (!el || !el.clientWidth) return;
                const idx = Math.round(el.scrollLeft / el.clientWidth);
                setActiveProviderSlide(
                  Math.max(0, Math.min(sortedProviders.length - 1, idx))
                );
              }}
              className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {sortedProviders.map((p) => (
                <div key={p._id} className="w-full shrink-0 snap-center">
                  <ProviderCard provider={p} viewMode="list" />
                </div>
              ))}
            </div>

            {sortedProviders.length > 1 && (
              <div className="mt-3 flex items-center justify-center gap-1.5">
                {sortedProviders.map((p, idx) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => {
                      const el = providerScrollRef.current;
                      if (!el) return;
                      el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' });
                      setActiveProviderSlide(idx);
                    }}
                    aria-label={`Go to provider ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-200 ${activeProviderSlide === idx ? 'w-4 bg-teal-700' : 'w-1.5 bg-stone-300'
                      }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Desktop/Tablet: Grid/List + Sort + Pagination */}
          <div className="hidden md:block">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-stone-600">
                Showing <span className="font-bold text-stone-900">{paginatedProviders.length}</span>{' '}
                results
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center rounded-xl border border-stone-200 bg-white p-1 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${viewMode === 'grid'
                        ? 'bg-teal-700 text-white shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                      }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" /> Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${viewMode === 'list'
                        ? 'bg-teal-700 text-white shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                      }`}
                  >
                    <List className="h-3.5 w-3.5" /> List
                  </button>
                </div>

                <select
                  aria-label="Sort providers"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setProviderPage(1);
                  }}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 shadow-sm focus:border-teal-600 focus:outline-none"
                >
                  <option value="rating">Sort by: Highest Rated</option>
                  <option value="completedBookings">Sort by: Most Completed Jobs</option>
                  <option value="experience">Sort by: Most Experienced</option>
                </select>
              </div>
            </div>

            <div
              className={
                viewMode === 'grid' ? 'grid gap-4 md:grid-cols-2' : 'space-y-4'
              }
            >
              {paginatedProviders.map((p) => (
                <ProviderCard key={p._id} provider={p} viewMode={viewMode} />
              ))}
            </div>

            {totalProviderPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={providerPage <= 1}
                  onClick={() => setProviderPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 shadow-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {Array.from({ length: totalProviderPages }, (_, idx) => idx + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setProviderPage(num)}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold transition ${providerPage === num
                        ? 'bg-teal-700 text-white shadow-sm'
                        : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={providerPage >= totalProviderPages}
                  onClick={() => setProviderPage((p) => Math.min(totalProviderPages, p + 1))}
                  aria-label="Next page"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 shadow-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <HowItWorks />

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-teal-800 px-6 py-12 text-center text-white shadow-card sm:px-10 md:flex-row md:text-left">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Are you a skilled service professional?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-teal-100">
              Join Local Finder to receive verified customer bookings, manage your weekly schedule,
              and grow your local business.
            </p>
          </div>
          <Link
            to="/register?role=provider"
            className="shrink-0 rounded-xl bg-white px-6 py-3 text-sm font-bold text-teal-800 shadow-md transition hover:bg-orange-50"
          >
            Register as a Provider
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
