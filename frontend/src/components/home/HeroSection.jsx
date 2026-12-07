import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  Star,
  CheckCircle2,
  MapPin,
  LayoutGrid,
  Search,
  LocateFixed,
  X,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SearchBar from '../common/SearchBar';
import LocationSelector from './LocationSelector';
import { useLocationContext } from '../../hooks/useLocation';
import { locationService } from '../../services/locationService';
import { useDebounce } from '../../hooks/useDebounce';

const FALLBACK_HERO_IMG =
  'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1600&q=80';

const HeroSection = () => {
  const navigate = useNavigate();
  const {
    location,
    detecting,
    detectCurrentLocation,
    setManualLocation,
    setSelectedLocation,
  } = useLocationContext();

  const [mobileLoc, setMobileLoc] = useState(
    location?.source === 'default'
      ? ''
      : location?.formattedAddress || location?.city || ''
  );
  const [mobileQuery, setMobileQuery] = useState('');
  const [mobileSuggestions, setMobileSuggestions] = useState([]);
  const [mobileDropdown, setMobileDropdown] = useState(false);
  const [mobileSubmitting, setMobileSubmitting] = useState(false);
  const mobileTypedRef = useRef(false);
  const debouncedMobileLoc = useDebounce(mobileLoc, 300);

  useEffect(() => {
    if (location?.source !== 'default') {
      const next = location?.formattedAddress || location?.city || '';
      if (next && next !== mobileLoc) {
        mobileTypedRef.current = false;
        setMobileLoc(next);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.formattedAddress, location?.city, location?.source]);

  useEffect(() => {
    if (!mobileTypedRef.current) return;
    const trimmed = debouncedMobileLoc.trim();
    if (trimmed.length < 2) {
      setMobileSuggestions([]);
      setMobileDropdown(false);
      return;
    }

    const controller = new AbortController();
    locationService
      .autocomplete(trimmed, null, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setMobileSuggestions(res);
          setMobileDropdown(res.length > 0);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setMobileSuggestions([]);
          setMobileDropdown(false);
        }
      });

    return () => controller.abort();
  }, [debouncedMobileLoc]);

  const handleMobileSelect = async (item) => {
    setMobileDropdown(false);
    mobileTypedRef.current = false;
    try {
      const details = await locationService.getPlaceDetails(item);
      const saved = setSelectedLocation(details);
      setMobileLoc(saved.formattedAddress);
      toast.success(`Location updated to ${saved.city}`);
    } catch (err) {
      toast.error(err?.message || 'Could not select location');
    }
  };

  const handleMobileUseCurrent = async () => {
    mobileTypedRef.current = false;
    setMobileDropdown(false);
    try {
      const loc = await detectCurrentLocation();
      setMobileLoc(loc.formattedAddress);
      toast.success(`Location detected: ${loc.city}`);
    } catch (err) {
      toast.error(err?.message || 'Unable to detect your current location.');
    }
  };

  const handleMobileSearch = async (e) => {
    e.preventDefault();
    const trimmedLoc = mobileLoc.trim();
    const currentDisplay = location?.formattedAddress || location?.city || '';

    if (trimmedLoc && trimmedLoc !== currentDisplay) {
      setMobileSubmitting(true);
      try {
        await setManualLocation(trimmedLoc);
      } catch (err) {
        toast.error(err?.message || 'Could not find that location');
        setMobileSubmitting(false);
        return;
      }
      setMobileSubmitting(false);
    }

    const q = mobileQuery.trim();
    navigate(q ? `/services?search=${encodeURIComponent(q)}` : '/services');
  };

  return (
    <section className="relative overflow-hidden border-b border-stone-200/70 bg-[#FAF9F6] pb-14 pt-10 sm:pb-16 sm:pt-16">
      <img
        src="/images/banner.jpg"
        alt=""
        aria-hidden="true"
        onError={(e) => {
          e.currentTarget.src = FALLBACK_HERO_IMG;
        }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF9F6]/80 via-[#FAF9F6]/70 to-[#FAF9F6]" />

      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8 animate-fade-in-up">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-stone-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
          Home services done right,{' '}
          <span className="text-teal-700 underline decoration-orange-400/60 decoration-4 underline-offset-4">
            by local experts.
          </span>
        </h1>

        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-stone-700 sm:mt-4 sm:text-lg">
          Compare upfront pricing, browse verified reviews, and book skilled electricians,
          plumbers, carpenters, and AC technicians in your area.
        </p>

        {/* Mobile Search Card */}
        <div className="mt-6 md:hidden">
          <form
            onSubmit={handleMobileSearch}
            className="relative mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-3.5 text-left shadow-card"
          >
            <div className="relative flex items-center gap-2.5 border-b border-stone-100 pb-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-teal-700" />
              <input
                type="text"
                aria-label="Service location"
                value={mobileLoc}
                onChange={(e) => {
                  mobileTypedRef.current = true;
                  setMobileLoc(e.target.value);
                }}
                placeholder="Enter your city, area, or pincode"
                className="w-full min-w-0 bg-transparent text-sm font-medium text-stone-800 placeholder:text-stone-400 focus:outline-none"
              />
              {mobileLoc && (
                <button
                  type="button"
                  aria-label="Clear location"
                  onClick={() => {
                    mobileTypedRef.current = false;
                    setMobileLoc('');
                    setMobileSuggestions([]);
                    setMobileDropdown(false);
                  }}
                  className="shrink-0 rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}

              {mobileDropdown && mobileSuggestions.length > 0 && (
                <ul className="absolute left-0 right-0 top-full z-50 mt-2 max-h-52 divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200 bg-white shadow-xl">
                  {mobileSuggestions.map((item, idx) => (
                    <li key={item.placeId || idx}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleMobileSelect(item);
                        }}
                        className="flex w-full items-start gap-2.5 px-3 py-2 text-left text-xs hover:bg-stone-50"
                      >
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-stone-800">{item.mainText}</p>
                          {item.secondaryText && (
                            <p className="truncate text-[11px] text-stone-500">
                              {item.secondaryText}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center gap-2.5 py-2.5">
              <LayoutGrid className="h-4 w-4 shrink-0 text-teal-700" />
              <input
                type="text"
                aria-label="Search services"
                value={mobileQuery}
                onChange={(e) => setMobileQuery(e.target.value)}
                placeholder="All Services — electricians, plumbers..."
                className="w-full min-w-0 bg-transparent text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={mobileSubmitting}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-teal-700 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 active:scale-[0.99] disabled:opacity-60"
            >
              {mobileSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              <span>Search</span>
            </button>
          </form>

          <button
            type="button"
            onClick={handleMobileUseCurrent}
            disabled={detecting}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline disabled:opacity-60"
          >
            {detecting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" />
            )}
            <span>
              {detecting ? 'Detecting your location...' : 'Or use my current location'}
            </span>
          </button>
        </div>

        {/* Desktop Search Card */}
        <div className="relative mx-auto mt-8 hidden max-w-3xl rounded-2xl p-[3px] shadow-card md:block">
          <div
            aria-hidden="true"
            className="border-run-ring pointer-events-none absolute inset-0 rounded-2xl"
          />
          <div className="relative z-10 space-y-3 rounded-[13px] bg-white/95 p-4 text-left backdrop-blur-sm">
            <LocationSelector />
            <SearchBar />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-stone-700 sm:text-sm">
          <span className="flex items-center gap-1.5">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> 4.8+ Avg Rating
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-teal-700" /> Same-Day Slots
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-teal-700" /> Upfront Pricing
          </span>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
