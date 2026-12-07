import api from './api';
import {
  extractAddressParts,
  hasFrontendGoogleMapsKey,
  loadGoogleMapsLibraries,
} from '../utils/googleMapsLoader';

const extractErrorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

export const locationService = {
  createSessionToken: async () => {
    if (hasFrontendGoogleMapsKey()) {
      const { placesLib } = await loadGoogleMapsLibraries();
      if (placesLib?.AutocompleteSessionToken) {
        return new placesLib.AutocompleteSessionToken();
      }
    }
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  },

  autocomplete: async (query, sessionToken, signal) => {
    const trimmed = String(query || '').trim();
    if (trimmed.length < 2) return [];

    if (hasFrontendGoogleMapsKey()) {
      try {
        const { placesLib } = await loadGoogleMapsLibraries();
        if (signal?.aborted) return [];

        if (!placesLib?.AutocompleteSuggestion?.fetchAutocompleteSuggestions) {
          throw new Error(
            'Places API (New) AutocompleteSuggestion is unavailable. Enable "Places API (New)" in Google Cloud Console.'
          );
        }

        const request = {
          input: trimmed,
          includedRegionCodes: ['in'],
        };
        if (sessionToken) {
          request.sessionToken = sessionToken;
        }

        const { suggestions = [] } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(request);

        if (signal?.aborted) return [];

        return suggestions
          .filter((item) => item?.placePrediction)
          .map(({ placePrediction }) => ({
            placeId: placePrediction.placeId,
            description: placePrediction.text?.text || '',
            mainText:
              placePrediction.mainText?.text || placePrediction.text?.text || '',
            secondaryText: placePrediction.secondaryText?.text || '',
            placePrediction,
          }));
      } catch (err) {
        if (err?.name === 'AbortError') return [];
        throw new Error(extractErrorMessage(err, 'Unable to fetch location suggestions.'));
      }
    }

    try {
      const res = await api.get('/locations/search', {
        params: {
          q: trimmed,
          sessionToken: typeof sessionToken === 'string' ? sessionToken : undefined,
        },
        signal,
      });
      return res.data?.suggestions || [];
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return [];
      throw new Error(extractErrorMessage(err, 'Unable to fetch location suggestions.'));
    }
  },

  getPlaceDetails: async (suggestion, sessionToken) => {
    if (!suggestion) {
      throw new Error('No location suggestion selected.');
    }

    if (Number.isFinite(Number(suggestion.lat)) && Number.isFinite(Number(suggestion.lng))) {
      return {
        placeId: suggestion.placeId || null,
        formattedAddress: suggestion.formattedAddress || suggestion.description || suggestion.mainText,
        city: suggestion.city || suggestion.mainText || suggestion.description,
        postalCode: suggestion.postalCode || '',
        lat: Number(suggestion.lat),
        lng: Number(suggestion.lng),
      };
    }

    if (hasFrontendGoogleMapsKey() && suggestion.placePrediction) {
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'addressComponents'],
        });

        const lat =
          typeof place.location?.lat === 'function'
            ? place.location.lat()
            : Number(place.location?.lat);
        const lng =
          typeof place.location?.lng === 'function'
            ? place.location.lng()
            : Number(place.location?.lng);

        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          throw new Error('Selected place did not return valid coordinates.');
        }

        const { city, postalCode } = extractAddressParts(place.addressComponents || []);
        const formattedAddress = place.formattedAddress || place.displayName || suggestion.description;

        return {
          placeId: place.id || suggestion.placeId,
          formattedAddress,
          city: city || suggestion.mainText || formattedAddress,
          postalCode: postalCode || '',
          lat,
          lng,
        };
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Failed to retrieve selected place details.'));
      }
    }

    try {
      const res = await api.get('/locations/place-details', {
        params: {
          placeId: suggestion.placeId,
          sessionToken: typeof sessionToken === 'string' ? sessionToken : undefined,
        },
      });
      return res.data;
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Failed to retrieve selected place details.'));
    }
  },

  geocode: async (address) => {
    const trimmed = String(address || '').trim();
    if (!trimmed) {
      throw new Error('Please enter a city, area, or pincode.');
    }

    if (hasFrontendGoogleMapsKey()) {
      try {
        const { geocodingLib } = await loadGoogleMapsLibraries();
        const geocoder = new geocodingLib.Geocoder();
        const { results } = await geocoder.geocode({
          address: trimmed,
          componentRestrictions: { country: 'IN' },
        });

        if (!results?.length) {
          throw new Error(`No matching location found for "${trimmed}".`);
        }

        const top = results[0];
        const lat = top.geometry.location.lat();
        const lng = top.geometry.location.lng();
        const { city, postalCode } = extractAddressParts(top.address_components || []);

        return {
          placeId: top.place_id || null,
          formattedAddress: top.formatted_address,
          city: city || top.formatted_address,
          postalCode: postalCode || '',
          lat: Number(lat),
          lng: Number(lng),
          coordinates: [Number(lng), Number(lat)],
        };
      } catch (err) {
        throw new Error(extractErrorMessage(err, `Unable to find "${trimmed}".`));
      }
    }

    try {
      const res = await api.get('/locations/geocode', { params: { address: trimmed } });
      return res.data;
    } catch (err) {
      throw new Error(extractErrorMessage(err, `Unable to find "${trimmed}".`));
    }
  },

  reverseGeocode: async (lat, lng) => {
    if (hasFrontendGoogleMapsKey()) {
      try {
        const { geocodingLib } = await loadGoogleMapsLibraries();
        const geocoder = new geocodingLib.Geocoder();
        const { results } = await geocoder.geocode({
          location: { lat: Number(lat), lng: Number(lng) },
        });

        if (!results?.length) {
          throw new Error('Unable to resolve an address for your current coordinates.');
        }

        const top = results[0];
        const { city, postalCode } = extractAddressParts(top.address_components || []);

        return {
          placeId: top.place_id || null,
          formattedAddress: top.formatted_address,
          city: city || top.formatted_address,
          postalCode: postalCode || '',
          lat: Number(lat),
          lng: Number(lng),
        };
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Failed to convert your GPS coordinates to an address.'));
      }
    }

    try {
      const res = await api.get('/locations/reverse', { params: { lat, lng } });
      return res.data;
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Failed to convert your GPS coordinates to an address.'));
    }
  },
};
