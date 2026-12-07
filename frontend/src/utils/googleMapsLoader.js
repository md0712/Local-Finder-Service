const GOOGLE_MAPS_SCRIPT_ID = 'google-maps-js-sdk';

let loaderPromise = null;
let authFailed = false;

export const getFrontendGoogleMapsKey = () => {
  const key = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  if (!key || key === 'your_api_key_here') return '';
  return key;
};

export const hasFrontendGoogleMapsKey = () => Boolean(getFrontendGoogleMapsKey());

export const extractAddressParts = (components = []) => {
  const findByType = (types) => {
    const match = components.find((comp) =>
      types.some((t) => Array.isArray(comp.types) && comp.types.includes(t))
    );
    return match ? match.long_name || match.longText || '' : '';
  };

  const city =
    findByType(['locality']) ||
    findByType(['postal_town']) ||
    findByType(['administrative_area_level_2']) ||
    findByType(['sublocality_level_1', 'sublocality']) ||
    findByType(['administrative_area_level_1']);

  const postalCode = findByType(['postal_code']);

  return { city, postalCode };
};

export const loadGoogleMapsLibraries = async () => {
  const apiKey = getFrontendGoogleMapsKey();
  if (!apiKey) {
    throw new Error(
      'Google Maps API key is missing. Add VITE_GOOGLE_MAPS_API_KEY to frontend/.env.'
    );
  }

  if (authFailed) {
    throw new Error(
      'Google Maps authentication failed. Check your API key, billing, and enabled APIs (Maps JavaScript API, Places API (New), Geocoding API).'
    );
  }

  if (!loaderPromise) {
    loaderPromise = new Promise((resolve, reject) => {
      if (typeof window === 'undefined') {
        reject(new Error('Google Maps can only be loaded in a browser environment.'));
        return;
      }

      const previousAuthFailure = window.gm_authFailure;
      window.gm_authFailure = () => {
        authFailed = true;
        loaderPromise = null;
        if (typeof previousAuthFailure === 'function') {
          previousAuthFailure();
        }
        reject(
          new Error(
            'Google Maps authentication failed. Verify your API key, billing account, and enabled APIs.'
          )
        );
      };

      const resolveLibraries = async () => {
        try {
          const [placesLib, geocodingLib] = await Promise.all([
            window.google.maps.importLibrary('places'),
            window.google.maps.importLibrary('geocoding'),
          ]);
          resolve({ placesLib, geocodingLib });
        } catch (err) {
          loaderPromise = null;
          reject(
            new Error(
              err?.message || 'Failed to initialize Google Maps Places and Geocoding libraries.'
            )
          );
        }
      };

      if (window.google?.maps?.importLibrary) {
        resolveLibraries();
        return;
      }

      const existing = document.getElementById(GOOGLE_MAPS_SCRIPT_ID);
      if (existing) {
        existing.addEventListener('load', resolveLibraries, { once: true });
        existing.addEventListener(
          'error',
          () => {
            loaderPromise = null;
            reject(new Error('Failed to load Google Maps JavaScript API script.'));
          },
          { once: true }
        );
        return;
      }

      const script = document.createElement('script');
      script.id = GOOGLE_MAPS_SCRIPT_ID;
      script.async = true;
      script.defer = true;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
        apiKey
      )}&loading=async&libraries=places,geocoding`;
      script.onload = resolveLibraries;
      script.onerror = () => {
        loaderPromise = null;
        reject(
          new Error(
            'Could not load Google Maps JavaScript API. Check your internet connection and API key.'
          )
        );
      };
      document.head.appendChild(script);
    });
  }

  return loaderPromise;
};
