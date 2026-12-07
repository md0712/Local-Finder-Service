import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MapPin,
  Navigation,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  RotateCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLocationContext } from '../../hooks/useLocation';
import { locationService } from '../../services/locationService';
import { useDebounce } from '../../hooks/useDebounce';

const LocationSelector = ({ onLocationUpdated }) => {
  const {
    location,
    detecting,
    detectCurrentLocation,
    setManualLocation,
    setSelectedLocation,
  } = useLocationContext();

  const initialText =
    location?.source === 'default'
      ? ''
      : location?.formattedAddress || location?.city || '';

  const [inputValue, setInputValue] = useState(initialText);
  const [suggestions, setSuggestions] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [selectingPlace, setSelectingPlace] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [pendingPlace, setPendingPlace] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchError, setSearchError] = useState('');

  const containerRef = useRef(null);
  const sessionTokenRef = useRef(null);
  const userTypedRef = useRef(false);
  const lastFetchedQueryRef = useRef('');
  const abortControllerRef = useRef(null);

  const debouncedQuery = useDebounce(inputValue, 300);

  // Keep input synced when global location changes externally
  useEffect(() => {
    if (location?.source !== 'default') {
      const nextDisplay = location?.formattedAddress || location?.city || '';
      if (nextDisplay && nextDisplay !== inputValue) {
        userTypedRef.current = false;
        setInputValue(nextDisplay);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.formattedAddress, location?.city, location?.source]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setDropdownOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const ensureSessionToken = useCallback(async () => {
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = await locationService.createSessionToken().catch(() => null);
    }
    return sessionTokenRef.current;
  }, []);

  // Fetch Google Places Autocomplete suggestions only when user actively types
  useEffect(() => {
    const trimmed = debouncedQuery.trim();

    if (!userTypedRef.current) {
      return;
    }

    if (trimmed.length < 2) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setSuggestions([]);
      setSearching(false);
      setSearchError('');
      lastFetchedQueryRef.current = '';
      return;
    }

    // Prevent duplicate API requests for the exact same query
    if (trimmed === lastFetchedQueryRef.current && suggestions.length > 0) {
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let active = true;
    const runSearch = async () => {
      setSearching(true);
      setSearchError('');
      try {
        const token = await ensureSessionToken();
        const results = await locationService.autocomplete(
          trimmed,
          token,
          controller.signal
        );
        if (!active || controller.signal.aborted) return;
        lastFetchedQueryRef.current = trimmed;
        setSuggestions(results);
        setDropdownOpen(results.length > 0);
        setActiveIndex(-1);
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        setSuggestions([]);
        setSearchError(err?.message || 'Unable to fetch location suggestions.');
        setDropdownOpen(false);
      } finally {
        if (active && !controller.signal.aborted) {
          setSearching(false);
        }
      }
    };

    runSearch();

    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, ensureSessionToken]);

  const handleSelectSuggestion = async (suggestion) => {
    setErrorMsg('');
    setSuccessMsg('');
    setSearchError('');
    setSelectingPlace(true);
    setDropdownOpen(false);
    setActiveIndex(-1);

    try {
      const details = await locationService.getPlaceDetails(
        suggestion,
        sessionTokenRef.current
      );
      // Reset session token after completing a Place Details selection
      sessionTokenRef.current = null;
      lastFetchedQueryRef.current = '';

      const savedLoc = setSelectedLocation(details);
      userTypedRef.current = false;
      setInputValue(savedLoc.formattedAddress);
      setPendingPlace(null);
      setSuggestions([]);

      setSuccessMsg(`Location saved: ${savedLoc.formattedAddress}`);
      toast.success(`Location updated to ${savedLoc.city}`);
      onLocationUpdated?.({
        address: savedLoc.formattedAddress,
        lat: savedLoc.lat,
        lng: savedLoc.lng,
        ...savedLoc,
      });
    } catch (err) {
      const msg = err?.message || 'Could not retrieve details for the selected location.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSelectingPlace(false);
    }
  };

  const handleSetLocation = async (e) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) {
      const msg = 'Please enter or select a city, area, or pincode.';
      setErrorMsg(msg);
      setSuccessMsg('');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setDropdownOpen(false);
    setSaving(true);

    try {
      let savedLoc;
      if (pendingPlace && pendingPlace.formattedAddress === trimmed) {
        savedLoc = setSelectedLocation(pendingPlace);
      } else {
        savedLoc = await setManualLocation(trimmed);
      }

      userTypedRef.current = false;
      setInputValue(savedLoc.formattedAddress);
      setPendingPlace(null);

      const labelParts = [savedLoc.city, savedLoc.postalCode].filter(Boolean);
      const summary =
        labelParts.length > 0 && labelParts[0] !== savedLoc.formattedAddress
          ? `${savedLoc.formattedAddress} (${labelParts.join(' - ')})`
          : savedLoc.formattedAddress;

      setSuccessMsg(`Location saved: ${summary}`);
      toast.success(`Location updated to ${savedLoc.city}`);
      onLocationUpdated?.({
        address: savedLoc.formattedAddress,
        lat: savedLoc.lat,
        lng: savedLoc.lng,
        ...savedLoc,
      });
    } catch (err) {
      const msg = err?.message || 'Unable to validate and save this location.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setSearchError('');
    setDropdownOpen(false);
    setPendingPlace(null);

    try {
      const loc = await detectCurrentLocation();
      userTypedRef.current = false;
      setInputValue(loc.formattedAddress);
      setSuggestions([]);

      const accuracyNote =
        typeof loc.accuracy === 'number' ? ` (±${Math.round(loc.accuracy)} m)` : '';
      setSuccessMsg(`Current location detected: ${loc.formattedAddress}${accuracyNote}`);
      toast.success(`Location detected: ${loc.city}`);
      onLocationUpdated?.({
        address: loc.formattedAddress,
        lat: loc.lat,
        lng: loc.lng,
        accuracy: loc.accuracy,
        ...loc,
      });
    } catch (err) {
      const msg =
        err?.message || 'Unable to detect your current location. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleClear = () => {
    userTypedRef.current = false;
    setInputValue('');
    setPendingPlace(null);
    setSuggestions([]);
    setDropdownOpen(false);
    setErrorMsg('');
    setSuccessMsg('');
    setSearchError('');
    lastFetchedQueryRef.current = '';
  };

  const handleKeyDown = (e) => {
    if (!dropdownOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
      setActiveIndex(-1);
    }
  };

  const isBusy = detecting || saving || selectingPlace;

  return (
    <div ref={containerRef} className="relative w-full space-y-2">
      <div className="flex flex-col gap-2.5 md:flex-row md:items-stretch">
        {/* Search Input + Set Location Button */}
        <form
          onSubmit={handleSetLocation}
          className="group relative flex min-h-[50px] flex-1 items-center rounded-2xl border border-stone-200 bg-white p-1.5 shadow-sm transition-all duration-200 hover:border-stone-300 focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-600/10"
        >
          <div className="pointer-events-none flex items-center pl-3 pr-2 text-teal-700">
            {searching || selectingPlace ? (
              <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
            ) : (
              <MapPin className="h-4 w-4 transition-transform duration-200 group-focus-within:scale-110" />
            )}
          </div>

          <input
            type="text"
            role="combobox"
            aria-label="Service location"
            aria-expanded={dropdownOpen}
            aria-autocomplete="list"
            value={inputValue}
            onChange={(e) => {
              userTypedRef.current = true;
              setInputValue(e.target.value);
              setPendingPlace(null);
              if (errorMsg) setErrorMsg('');
              if (successMsg) setSuccessMsg('');
            }}
            onFocus={() => {
              if (userTypedRef.current && suggestions.length > 0) {
                setDropdownOpen(true);
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder="Enter your city, area, or pincode"
            className="w-full min-w-0 bg-transparent py-2 pr-2 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none"
          />

          {inputValue && !isBusy && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear location"
              className="mr-1.5 rounded-full p-1 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="submit"
            disabled={isBusy}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-teal-800 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-teal-600/30 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {saving || selectingPlace ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{selectingPlace ? 'Loading...' : 'Saving...'}</span>
              </>
            ) : (
              <span>Set</span>
            )}
          </button>
        </form>

        {/* Use My Location Button */}
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isBusy}
          className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-semibold text-teal-800 shadow-sm transition-all duration-200 hover:border-teal-300 hover:bg-teal-100/80 active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-teal-600/10 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
        >
          {detecting ? (
            <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
          ) : (
            <Navigation className="h-4 w-4 text-teal-700" />
          )}
          <span>{detecting ? 'Detecting Location...' : 'Use My Location'}</span>
        </button>
      </div>

      {/* Autocomplete Suggestions Dropdown */}
      {dropdownOpen && (searching || suggestions.length > 0) && (
        <div
          role="listbox"
          aria-label="Location suggestions"
          className="animate-fade-in-up absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl transition-all duration-150 md:right-auto md:w-[calc(100%-14rem)]"
        >
          {searching && suggestions.length === 0 && (
            <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-stone-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
              <span>Searching locations...</span>
            </div>
          )}

          {suggestions.length > 0 && (
            <ul className="max-h-64 divide-y divide-stone-100 overflow-y-auto">
              {suggestions.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={item.placeId || item.description || idx}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectSuggestion(item);
                      }}
                      className={`flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors ${
                        isActive ? 'bg-teal-50/90' : 'hover:bg-stone-50'
                      }`}
                    >
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-stone-800">
                          {item.mainText || item.description}
                        </p>
                        {item.secondaryText && (
                          <p className="truncate text-xs text-stone-500">
                            {item.secondaryText}
                          </p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {suggestions.length > 0 && (
            <div className="border-t border-stone-100 bg-stone-50/70 px-4 py-1.5 text-right text-[10px] font-medium text-stone-400">
              Powered by Google
            </div>
          )}
        </div>
      )}

      {/* GPS Accuracy Status */}
      {!errorMsg && location?.source === 'gps' && typeof location?.accuracy === 'number' && (
        <p className="px-1 text-[11px] text-stone-500">
          GPS accuracy: ±{Math.round(location.accuracy)} m
        </p>
      )}

      {/* Pending Selection Hint */}
      {!errorMsg && !successMsg && pendingPlace && (
        <div className="flex items-center gap-1.5 px-1 text-xs font-medium text-teal-700">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            Selected: {pendingPlace.formattedAddress} — click <strong>Set Location</strong> to apply.
          </span>
        </div>
      )}

      {/* Success Message */}
      {!errorMsg && successMsg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-medium text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs font-medium text-rose-700"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </span>
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            className="inline-flex items-center gap-1 font-bold text-rose-800 underline hover:text-rose-900"
          >
            <RotateCw className="h-3 w-3" /> Retry GPS
          </button>
        </div>
      )}
    </div>
  );
};

export default LocationSelector;
