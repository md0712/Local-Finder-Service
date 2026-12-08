import {
  extractAddressParts,
  hasFrontendGoogleMapsKey,
  loadGoogleMapsLibraries,
} from '../utils/googleMapsLoader';

const extractErrorMessage = (err, fallback) => err?.message || fallback;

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

    // OpenStreetMap Nominatim direct search (no backend required)
    const isPincode = /^\d{6}$/.test(trimmed);
    const params = new URLSearchParams({
      format: 'json',
      limit: '6',
      addressdetails: '1',
      countrycodes: 'in',
      q: isPincode ? `${trimmed}, India` : trimmed,
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      signal,
    });
    if (!res.ok) return [];
    const results = await res.json();
    if (!Array.isArray(results)) return [];

    return results.map((item) => {
      const parts = String(item.display_name || '').split(',').map((p) => p.trim());
      const addr = item.address || {};
      const city =
        addr.city || addr.town || addr.village || addr.state_district || addr.state || '';
      return {
        placeId: item.place_id ? String(item.place_id) : null,
        description: parts.slice(0, 4).join(', '),
        mainText: parts[0] || item.display_name,
        secondaryText: parts.slice(1, 4).join(', '),
        lat: Number(item.lat),
        lng: Number(item.lon),
        formattedAddress: parts.slice(0, 3).join(', '),
        city: city || parts[0] || '',
        postalCode: addr.postcode || '',
      };
    });
  },

  getPlaceDetails: async (suggestion) => {
    if (!suggestion) {
      throw new Error('No location suggestion selected.');
    }

    if (Number.isFinite(Number(suggestion.lat)) && Number.isFinite(Number(suggestion.lng))) {
      return {
        placeId: suggestion.placeId || null,
        formattedAddress:
          suggestion.formattedAddress || suggestion.description || suggestion.mainText,
        city: suggestion.city || suggestion.mainText || suggestion.description,
        postalCode: suggestion.postalCode || '',
        lat: Number(suggestion.lat),
        lng: Number(suggestion.lng),
      };
    }

    if (hasFrontendGoogleMapsKey() && suggestion.placePrediction) {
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
      const formattedAddress =
        place.formattedAddress || place.displayName || suggestion.description;

      return {
        placeId: place.id || suggestion.placeId,
        formattedAddress,
        city: city || suggestion.mainText || formattedAddress,
        postalCode: postalCode || '',
        lat,
        lng,
      };
    }

    throw new Error('Unable to resolve place details.');
  },

  geocode: async (address) => {
    const trimmed = String(address || '').trim();
    if (!trimmed) {
      throw new Error('Please enter a city, area, or pincode.');
    }

    if (hasFrontendGoogleMapsKey()) {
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
    }

    // OpenStreetMap Nominatim direct geocode
    const isPincode = /^\d{6}$/.test(trimmed);
    const params = new URLSearchParams({
      format: 'json',
      limit: '1',
      addressdetails: '1',
      countrycodes: 'in',
      q: isPincode ? `${trimmed}, India` : trimmed,
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`);
    const results = await res.json();
    if (!Array.isArray(results) || results.length === 0) {
      return {
        placeId: null,
        formattedAddress: trimmed,
        city: trimmed,
        postalCode: isPincode ? trimmed : '',
        lat: 13.0827,
        lng: 80.2707,
      };
    }

    const top = results[0];
    const addr = top.address || {};
    const city =
      addr.city || addr.town || addr.village || addr.state_district || addr.state || '';
    const formattedAddress = top.display_name.split(',').slice(0, 3).join(',').trim();

    return {
      placeId: top.place_id ? String(top.place_id) : null,
      formattedAddress,
      city: city || formattedAddress,
      postalCode: addr.postcode || '',
      lat: Number(top.lat),
      lng: Number(top.lon),
    };
  },
};
