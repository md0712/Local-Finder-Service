import React, { createContext, useState, useCallback } from 'react';
import { DEFAULT_COORDINATES } from '../utils/constants';
import { locationService } from '../services/locationService';

export const LocationContext = createContext(null);

const STORAGE_KEY = 'lsf_location';
const STALE_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes

const isValidCoords = (lat, lng) =>
  Number.isFinite(Number(lat)) &&
  Number.isFinite(Number(lng)) &&
  Number(lat) >= -90 &&
  Number(lat) <= 90 &&
  Number(lng) >= -180 &&
  Number(lng) <= 180;

const getInitialLocation = () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (isValidCoords(parsed.lat, parsed.lng) && (parsed.formattedAddress || parsed.city)) {
        const isOld =
          parsed.detectedAt && Date.now() - Number(parsed.detectedAt) > STALE_THRESHOLD_MS;
        return {
          ...parsed,
          isStale: Boolean(isOld && parsed.source === 'gps'),
        };
      }
    } catch {
      // ignore invalid stored JSON
    }
  }
  return {
    ...DEFAULT_COORDINATES,
    formattedAddress: DEFAULT_COORDINATES.city,
    postalCode: '',
    placeId: null,
    source: 'default',
    isApproximate: false,
  };
};

export const LocationProvider = ({ children }) => {
  const [location, setLocation] = useState(getInitialLocation);
  const [detecting, setDetecting] = useState(false);

  const updateLocation = useCallback((newLoc) => {
    const lat = Number(newLoc?.lat);
    const lng = Number(newLoc?.lng);
    if (!isValidCoords(lat, lng)) {
      throw new Error('Cannot save location without valid coordinates.');
    }

    const formattedAddress = String(newLoc?.formattedAddress || newLoc?.city || '').trim();
    if (!formattedAddress) {
      throw new Error('Cannot save location without a valid address.');
    }

    const normalized = {
      lat,
      lng,
      address: formattedAddress,
      formattedAddress,
      city: String(newLoc?.city || formattedAddress).trim(),
      postalCode: String(newLoc?.postalCode || '').trim(),
      placeId: newLoc?.placeId || null,
      accuracy: typeof newLoc?.accuracy === 'number' ? newLoc.accuracy : null,
      source: newLoc?.source || 'manual',
      isApproximate: false,
      isStale: false,
      detectedAt: newLoc?.detectedAt || Date.now(),
    };

    setLocation(normalized);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }, []);

  const setSelectedLocation = useCallback(
    (placeData) => updateLocation({ ...placeData, source: placeData?.source || 'places' }),
    [updateLocation]
  );

  const detectCurrentLocation = useCallback(async () => {
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      throw new Error('Location detection requires a secure HTTPS or localhost connection.');
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error(
        'Internet connection is unavailable. Please check your connection and try again.'
      );
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      throw new Error('Geolocation is not supported by your browser.');
    }

    if (navigator.permissions?.query) {
      try {
        const permStatus = await navigator.permissions.query({ name: 'geolocation' });
        if (permStatus.state === 'denied') {
          throw new Error(
            'Location permission was denied. Please allow location access in your browser settings and try again.'
          );
        }
      } catch (permErr) {
        if (permErr.message?.includes('Location permission was denied')) {
          throw permErr;
        }
      }
    }

    setDetecting(true);
    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
        });
      }).catch((err) => {
        if (err?.code === 1) {
          throw new Error(
            'Location permission was denied. Please enable location access in your browser settings.'
          );
        }
        if (err?.code === 2) {
          throw new Error(
            'Your current location is unavailable. Please check device GPS/location services or search manually.'
          );
        }
        if (err?.code === 3) {
          throw new Error('Location request timed out. Please try again or search manually.');
        }
        throw new Error(err?.message || 'Unable to detect your current location.');
      });

      const lat = Number(pos.coords.latitude);
      const lng = Number(pos.coords.longitude);
      const accuracy =
        typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : null;

      const geocoded = await locationService.reverseGeocode(lat, lng);

      return updateLocation({
        lat,
        lng,
        formattedAddress: geocoded.formattedAddress,
        city: geocoded.city,
        postalCode: geocoded.postalCode,
        placeId: geocoded.placeId,
        accuracy,
        source: 'gps',
      });
    } finally {
      setDetecting(false);
    }
  }, [updateLocation]);

  const setManualLocation = useCallback(
    async (addressText) => {
      const trimmed = String(addressText || '').trim();
      if (!trimmed) {
        throw new Error('Please enter a city, area, or pincode.');
      }

      const geocoded = await locationService.geocode(trimmed);
      const lat = Number(geocoded.lat ?? geocoded.coordinates?.[1]);
      const lng = Number(geocoded.lng ?? geocoded.coordinates?.[0]);

      return updateLocation({
        lat,
        lng,
        formattedAddress: geocoded.formattedAddress || trimmed,
        city: geocoded.city || geocoded.formattedAddress || trimmed,
        postalCode: geocoded.postalCode || '',
        placeId: geocoded.placeId || null,
        accuracy: null,
        source: 'manual',
      });
    },
    [updateLocation]
  );

  return (
    <LocationContext.Provider
      value={{
        location,
        detecting,
        updateLocation,
        setSelectedLocation,
        detectCurrentLocation,
        setManualLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};
