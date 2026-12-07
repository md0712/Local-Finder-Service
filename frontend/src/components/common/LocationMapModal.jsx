import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Navigation,
  ExternalLink,
  Star,
  Briefcase,
  RotateCw,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import { useLocationContext } from '../../hooks/useLocation';
import { useDebounce } from '../../hooks/useDebounce';
import { providerService } from '../../services/providerService';
import { locationService } from '../../services/locationService';
import { formatCurrency } from '../../utils/formatCurrency';

const QUICK_AREAS = [
  { label: 'Anna Nagar, Chennai', lat: 13.085, lng: 80.2101 },
  { label: 'T. Nagar, Chennai', lat: 13.0418, lng: 80.2341 },
  { label: 'Velachery, Chennai', lat: 12.9815, lng: 80.218 },
  { label: 'Adyar, Chennai', lat: 13.0012, lng: 80.2565 },
  { label: 'Indiranagar, Bengaluru', lat: 12.9784, lng: 77.6408 },
];

const LocationMapModal = ({ isOpen, onClose }) => {
  const { location, detecting, detectCurrentLocation, setManualLocation, updateLocation } =
    useLocationContext();
  const [manualInput, setManualInput] = useState('');
  const debouncedQuery = useDebounce(manualInput, 350);
  const [suggestions, setSuggestions] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [mapFocus, setMapFocus] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersRef = useRef([]);

  const activeLat = Number(mapFocus?.lat ?? location?.lat ?? 12.9716);
  const activeLng = Number(mapFocus?.lng ?? location?.lng ?? 77.5946);
  const activeLabel = mapFocus?.label || location?.city || 'Select Location';

  // Fetch nearby providers whenever modal opens or coordinates change
  useEffect(() => {
    if (!isOpen) return;
    setMapFocus(null);
    setErrorMsg('');

    if (location?.lat && location?.lng) {
      setLoadingProviders(true);
      providerService
        .getNearbyProviders({ lat: location.lat, lng: location.lng, radius: 30 })
        .then((res) => setProviders(res.providers || []))
        .catch(() => setProviders([]))
        .finally(() => setLoadingProviders(false));
    }
  }, [isOpen, location?.lat, location?.lng]);

  // Autocomplete search
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    locationService
      .search(debouncedQuery)
      .then((res) => setSuggestions(res.suggestions || []))
      .catch(() => setSuggestions([]));
  }, [debouncedQuery]);

  // Initialize Leaflet map when modal opens
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, {
        center: [activeLat, activeLng],
        zoom: 14,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(mapInstanceRef.current);
    }

    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
    };
  }, [isOpen]);

  // Clean up map instance when modal closes
  useEffect(() => {
    if (!isOpen && mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
      layersRef.current = [];
    }
  }, [isOpen]);

  // Update Blue Dot, Accuracy Circle, and Provider Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!isOpen || !map) return;

    layersRef.current.forEach((layer) => map.removeLayer(layer));
    layersRef.current = [];

    const hasUserLocation =
      location?.lat !== undefined &&
      location?.lng !== undefined &&
      location?.source !== 'default';

    if (hasUserLocation) {
      const userLat = Number(location.lat);
      const userLng = Number(location.lng);

      // Google Maps-style accuracy circle using browser's reported position.coords.accuracy
      if (location.source === 'gps' && typeof location.accuracy === 'number' && location.accuracy > 0) {
        const accuracyCircle = L.circle([userLat, userLng], {
          radius: location.accuracy,
          color: '#3b82f6',
          weight: 1.5,
          fillColor: '#60a5fa',
          fillOpacity: 0.2,
        }).addTo(map);
        layersRef.current.push(accuracyCircle);
      }

      // Google Maps-style blue dot for GPS, or amber/teal dot for manual/approximate
      const dotColor = location.isApproximate ? '#d97706' : '#2563eb';
      const userDot = L.circleMarker([userLat, userLng], {
        radius: 8,
        color: '#ffffff',
        weight: 3,
        fillColor: dotColor,
        fillOpacity: 1,
      })
        .bindPopup(
          `<strong>${location.city}</strong>${
            location.accuracy ? `<br/>Accuracy: ±${location.accuracy} m` : ''
          }${location.isApproximate ? '<br/><em>Approximate (IP-based)</em>' : ''}${
            location.isStale ? '<br/><em>Last known (old location)</em>' : ''
          }`
        )
        .addTo(map);
      layersRef.current.push(userDot);
    }

    // Provider markers
    providers.forEach((p) => {
      const coords = p.location?.coordinates;
      if (!coords || coords.length < 2) return;
      const pLat = Number(coords[1]);
      const pLng = Number(coords[0]);
      const name = p.businessName || p.user?.name || 'Provider';

      const marker = L.circleMarker([pLat, pLng], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#0f766e',
        fillOpacity: 0.95,
      })
        .bindPopup(`<strong>${name}</strong><br/>${p.distanceKm ?? ''} km away`)
        .addTo(map);
      layersRef.current.push(marker);
    });

    const zoomLevel =
      !mapFocus && location?.accuracy && location.accuracy > 1000 ? 12 : 14;
    map.setView([activeLat, activeLng], zoomLevel, { animate: true });
  }, [isOpen, location, providers, mapFocus, activeLat, activeLng]);

  const handleSelectSuggestion = (item) => {
    setErrorMsg('');
    updateLocation({
      lat: item.lat,
      lng: item.lng,
      city: item.label,
      accuracy: null,
      source: 'manual',
      isApproximate: false,
    });
    setMapFocus(null);
    setManualInput('');
    setSuggestions([]);
    toast.success(`Location set to ${item.label}`);
  };

  const handleDetectExact = async () => {
    setErrorMsg('');
    try {
      const loc = await detectCurrentLocation(1);
      setMapFocus(null);
      if (loc.isApproximate) {
        toast(`Approximate location (IP): ${loc.city}`, { icon: '📍' });
      } else {
        toast.success(`Location detected: ${loc.city}`);
      }
    } catch (err) {
      const msg =
        err?.message || 'Unable to determine your current location. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    setErrorMsg('');
    const loc = await setManualLocation(manualInput);
    if (loc) {
      setMapFocus(null);
      setManualInput('');
      setSuggestions([]);
      toast.success(`Location set to ${loc.city}`);
    }
  };

  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${activeLat},${activeLng}`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Your Location & Nearby Providers" maxWidth="max-w-4xl">
      <div className="space-y-4">
        <div className="relative">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <form onSubmit={handleManualSubmit} className="relative flex flex-1 items-center">
              <MapPin className="pointer-events-none absolute left-3.5 h-4 w-4 text-orange-600" />
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Type your exact street, area, or pincode..."
                className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-10 pr-16 text-sm text-stone-800 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-200"
              >
                Set
              </button>
            </form>

            <button
              type="button"
              onClick={handleDetectExact}
              disabled={detecting}
              className="btn-primary shrink-0 py-2 text-xs"
            >
              <Navigation className="h-3.5 w-3.5" />
              {detecting ? 'Detecting Location...' : 'Use My Location'}
            </button>
          </div>

          {suggestions.length > 0 && (
            <div className="absolute left-0 right-0 z-[1000] mt-1 max-h-48 overflow-y-auto rounded-xl border border-stone-200 bg-white shadow-lg">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectSuggestion(s)}
                  className="flex w-full items-start gap-2 border-b border-stone-100 px-3.5 py-2.5 text-left text-xs hover:bg-teal-50 last:border-0"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                  <span className="text-stone-800">{s.fullAddress}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-stone-400">Quick select:</span>
            {QUICK_AREAS.map((area) => (
              <button
                key={area.label}
                type="button"
                onClick={() => handleSelectSuggestion(area)}
                className="rounded-full border border-stone-200 bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-stone-700 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800"
              >
                {area.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={handleDetectExact}
                className="inline-flex items-center gap-1 font-bold underline"
              >
                <RotateCw className="h-3 w-3" /> Retry
              </button>
            </div>
          )}

          {!errorMsg && location?.source === 'gps' && location?.accuracy > 200 && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Low location accuracy (±{location.accuracy} m). Indoor or Wi-Fi positioning may be approximate.
              </span>
              <button
                type="button"
                onClick={handleDetectExact}
                className="inline-flex items-center gap-1 font-bold underline"
              >
                <RotateCw className="h-3 w-3" /> Retry
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-stone-200 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="truncate font-semibold text-stone-800">{activeLabel}</span>
                {location?.source === 'gps' && typeof location?.accuracy === 'number' && (
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                    ±{location.accuracy} m
                  </span>
                )}
                {location?.isApproximate && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                    Approximate (IP)
                  </span>
                )}
                {location?.isStale && (
                  <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                    Old location
                  </span>
                )}
              </div>
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-teal-700 hover:underline"
              >
                Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div ref={mapContainerRef} className="h-72 w-full bg-stone-100" />
          </div>

          <div className="flex flex-col rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5 lg:col-span-5">
            <div className="mb-2.5 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Nearby Pros ({providers.length})
              </h4>
              {mapFocus && (
                <button
                  type="button"
                  onClick={() => setMapFocus(null)}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  Reset to My Location
                </button>
              )}
            </div>

            {loadingProviders ? (
              <p className="py-8 text-center text-xs text-stone-400">Finding nearby professionals...</p>
            ) : providers.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl bg-white p-4 text-center text-xs text-stone-500">
                <p>No providers found within 30 km of {location?.city}.</p>
                <Link to="/services" onClick={onClose} className="mt-2 font-semibold text-teal-700 underline">
                  Explore All Services
                </Link>
              </div>
            ) : (
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {providers.map((p) => {
                  const coords = p.location?.coordinates;
                  const name = p.businessName || p.user?.name;
                  return (
                    <div
                      key={p._id}
                      className="rounded-xl border border-stone-200 bg-white p-3 space-y-2.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-stone-900">{name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-stone-500">
                          <span className="flex items-center gap-1 font-semibold text-amber-600">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {p.rating ? p.rating.toFixed(1) : 'New'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Briefcase className="h-3 w-3" /> {p.experienceYears} yrs
                          </span>
                          <span className="font-semibold text-teal-700">{p.distanceKm} km away</span>
                          <span>{formatCurrency(p.hourlyRate)}/hr</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {coords?.length === 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setMapFocus({ lat: coords[1], lng: coords[0], label: name })
                            }
                            className="btn-secondary flex-1 px-2.5 py-1.5 text-xs"
                          >
                            Show on Map
                          </button>
                        )}
                        <Link
                          to={`/providers/${p._id}`}
                          onClick={onClose}
                          className="btn-primary flex-1 px-2.5 py-1.5 text-center text-xs"
                        >
                          Book
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default LocationMapModal;
