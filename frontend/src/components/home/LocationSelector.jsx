import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapPin, Loader2, CheckCircle2, AlertCircle, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLocationContext } from '../../hooks/useLocation';
import { locationService } from '../../services/locationService';
import { useDebounce } from '../../hooks/useDebounce';

const LocationSelector = ({ onLocationUpdated }) => {
  const { location, setManualLocation, setSelectedLocation } = useLocationContext();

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
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const containerRef = useRef(null);
  const sessionTokenRef = useRef(null);
  const userTypedRef = useRef(false);
  const lastFetchedQueryRef = useRef('');
  const abortControllerRef = useRef(null);

  const debouncedQuery = useDebounce(inputValue, 300);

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

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!userTypedRef.current) return;

    if (trimmed.length < 2) {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      setSuggestions([]);
      setSearching(false);
      lastFetchedQueryRef.current = '';
      return;
    }

    if (trimmed === lastFetchedQueryRef.current && suggestions.length > 0) return;

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let active = true;
    const runSearch = async () => {
      setSearching(true);
      try {
        const token = await ensureSessionToken();
        const results = await locationService.autocomplete(trimmed, token, controller.signal);
        if (!active || controller.signal.aborted) return;
        lastFetchedQueryRef.current = trimmed;
        setSuggestions(results);
        setDropdownOpen(results.length > 0);
        setActiveIndex(-1);
      } catch {
        if (!active || controller.signal.aborted) return;
        setSuggestions([]);
        setDropdownOpen(false);
      } finally {
        if (active && !controller.signal.aborted) setSearching(false);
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
    setSelectingPlace(true);
    setDropdownOpen(false);
    setActiveIndex(-1);

    try {
      const details = await locationService.getPlaceDetails(suggestion, sessionTokenRef.current);
      sessionTokenRef.current = null;
      lastFetchedQueryRef.current = '';

      const savedLoc = setSelectedLocation(details);
      userTypedRef.current = false;
      setInputValue(savedLoc.formattedAddress);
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
      setErrorMsg('Please enter or select a city, area, or pincode.');
      setSuccessMsg('');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setDropdownOpen(false);
    setSaving(true);

    try {
      const savedLoc = await setManualLocation(trimmed);
      userTypedRef.current = false;
      setInputValue(savedLoc.formattedAddress);

      setSuccessMsg(`Location saved: ${savedLoc.formattedAddress}`);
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

  const handleClear = () => {
    userTypedRef.current = false;
    setInputValue('');
    setSuggestions([]);
    setDropdownOpen(false);
    setErrorMsg('');
    setSuccessMsg('');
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

  const isBusy = saving || selectingPlace;

  return (
    <div ref={containerRef} className="relative w-full space-y-2">
      <form
        onSubmit={handleSetLocation}
        className="group relative flex min-h-[50px] w-full items-center rounded-2xl border border-stone-200 bg-white p-1.5 shadow-sm transition-all duration-200 hover:border-stone-300 focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-600/10"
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

      {dropdownOpen && (searching || suggestions.length > 0) && (
        <div
          role="listbox"
          aria-label="Location suggestions"
          className="animate-fade-in-up absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl transition-all duration-150"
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
        </div>
      )}

      {!errorMsg && successMsg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-medium text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs font-medium text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};

export default LocationSelector;
