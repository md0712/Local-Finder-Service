import React, { createContext, useState, useCallback } from 'react';
import { DEFAULT_COORDINATES } from '../utils/constants';
import { locationService } from '../services/locationService';

export const LocationContext = createContext(null);

const STORAGE_KEY = 'lsf_location';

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
        return parsed;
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
  };
};

export const LocationProvider = ({ children }) => {
  const [location, setLocation] = useState(getInitialLocation);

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
      source: newLoc?.source || 'manual',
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
        source: 'manual',
      });
    },
    [updateLocation]
  );

  return (
    <LocationContext.Provider
      value={{
        location,
        updateLocation,
        setSelectedLocation,
        setManualLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};
