const ApiError = require('../utils/ApiError');
const { calculateDistanceKm } = require('../utils/distanceCalculator');

const getGoogleMapsApiKey = () => (process.env.GOOGLE_MAPS_API_KEY || '').trim();

const extractAddressParts = (components = []) => {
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

const geocodeAddress = async (addressText) => {
  const apiKey = getGoogleMapsApiKey();

  if (apiKey) {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
      addressText
    )}&key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'ZERO_RESULTS' || !data.results?.length) {
      throw new ApiError(404, `No matching location found for "${addressText}".`);
    }

    if (data.status !== 'OK') {
      throw new ApiError(
        502,
        data.error_message || `Google Geocoding API error: ${data.status}`
      );
    }

    const top = data.results[0];
    const { lat, lng } = top.geometry.location;
    const { city, postalCode } = extractAddressParts(top.address_components);

    return {
      configured: true,
      provider: 'google',
      placeId: top.place_id || null,
      formattedAddress: top.formatted_address,
      city: city || top.formatted_address,
      postalCode: postalCode || '',
      lat: Number(lat),
      lng: Number(lng),
      coordinates: [Number(lng), Number(lat)],
    };
  }

  // Fallback: OpenStreetMap Nominatim when GOOGLE_MAPS_API_KEY is not set
  const isPincode = /^\d{6}$/.test(addressText.trim());
  const nomQuery = isPincode ? `${addressText.trim()}, India` : addressText;
  const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&countrycodes=in&q=${encodeURIComponent(
    nomQuery
  )}`;
  const res = await fetch(nomUrl, {
    headers: { 'User-Agent': 'LocalServiceFinder/1.0' },
  });
  const results = await res.json();
  if (!Array.isArray(results) || results.length === 0) {
    throw new ApiError(404, `No matching location found for "${addressText}".`);
  }

  const top = results[0];
  const addr = top.address || {};
  const city =
    addr.city || addr.town || addr.village || addr.state_district || addr.state || '';
  const formattedAddress = top.display_name.split(',').slice(0, 3).join(',').trim();

  return {
    configured: true,
    provider: 'nominatim',
    placeId: top.place_id ? String(top.place_id) : null,
    formattedAddress,
    city: city || formattedAddress,
    postalCode: addr.postcode || '',
    lat: Number(top.lat),
    lng: Number(top.lon),
    coordinates: [Number(top.lon), Number(top.lat)],
  };
};

const reverseGeocode = async (lat, lng) => {
  const apiKey = getGoogleMapsApiKey();

  if (apiKey) {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(
      `${lat},${lng}`
    )}&key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'ZERO_RESULTS' || !data.results?.length) {
      throw new ApiError(404, 'Unable to resolve an address for these coordinates.');
    }

    if (data.status !== 'OK') {
      throw new ApiError(
        502,
        data.error_message || `Google Geocoding API error: ${data.status}`
      );
    }

    const top = data.results[0];
    const { city, postalCode } = extractAddressParts(top.address_components);

    return {
      configured: true,
      provider: 'google',
      placeId: top.place_id || null,
      formattedAddress: top.formatted_address,
      city: city || top.formatted_address,
      postalCode: postalCode || '',
      lat: Number(lat),
      lng: Number(lng),
    };
  }

  // Fallback: OpenStreetMap Nominatim
  const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
    lat
  )}&lon=${encodeURIComponent(lng)}`;
  const res = await fetch(nomUrl, {
    headers: { 'User-Agent': 'LocalServiceFinder/1.0' },
  });
  const data = await res.json();
  if (!data?.display_name) {
    throw new ApiError(404, 'Unable to resolve an address for these coordinates.');
  }

  const addr = data.address || {};
  const city =
    addr.city || addr.town || addr.village || addr.state_district || addr.state || '';
  const area =
    addr.neighbourhood || addr.suburb || addr.residential || addr.road || '';
  const formattedAddress =
    [area, city].filter(Boolean).join(', ') ||
    data.display_name.split(',').slice(0, 3).join(',').trim();

  return {
    configured: true,
    provider: 'nominatim',
    placeId: data.place_id ? String(data.place_id) : null,
    formattedAddress,
    city: city || formattedAddress,
    postalCode: addr.postcode || '',
    lat: Number(lat),
    lng: Number(lng),
  };
};

// Places API (New): Autocomplete (with Nominatim fallback if GOOGLE_MAPS_API_KEY is unset)
const searchAddresses = async (query, sessionToken) => {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) return [];

  const apiKey = getGoogleMapsApiKey();
  if (apiKey) {
    const body = {
      input: trimmed,
      includedRegionCodes: ['in'],
    };
    if (sessionToken) {
      body.sessionToken = String(sessionToken);
    }

    const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new ApiError(
        response.status === 403 || response.status === 401 ? 502 : response.status,
        data?.error?.message || 'Google Places Autocomplete request failed.'
      );
    }

    const suggestions = Array.isArray(data.suggestions) ? data.suggestions : [];
    return suggestions
      .filter((item) => item.placePrediction)
      .map(({ placePrediction }) => ({
        placeId: placePrediction.placeId,
        description: placePrediction.text?.text || '',
        mainText:
          placePrediction.structuredFormat?.mainText?.text ||
          placePrediction.text?.text ||
          '',
        secondaryText: placePrediction.structuredFormat?.secondaryText?.text || '',
      }));
  }

  // Fallback: OpenStreetMap Nominatim search
  try {
    const isPincode = /^\d{6}$/.test(trimmed);
    const params = new URLSearchParams({
      format: 'json',
      limit: '6',
      addressdetails: '1',
      countrycodes: 'in',
      q: isPincode ? `${trimmed}, India` : trimmed,
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: { 'User-Agent': 'LocalServiceFinder/1.0' },
    });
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
  } catch {
    return [];
  }
};

// Places API (New): Place Details
const getPlaceDetails = async (placeId, sessionToken) => {
  if (!placeId || !String(placeId).trim()) {
    throw new ApiError(400, 'placeId query parameter is required');
  }

  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    throw new ApiError(400, 'Place details lookup requires GOOGLE_MAPS_API_KEY.');
  }

  const params = new URLSearchParams();
  if (sessionToken) {
    params.set('sessionToken', String(sessionToken));
  }
  const qs = params.toString() ? `?${params.toString()}` : '';
  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(
    String(placeId).trim()
  )}${qs}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'id,displayName,formattedAddress,location,addressComponents',
    },
  });

  const data = await response.json();
  if (!response.ok) {
    throw new ApiError(
      response.status === 403 || response.status === 401 ? 502 : response.status,
      data?.error?.message || 'Google Place Details request failed.'
    );
  }

  if (!data.location) {
    throw new ApiError(404, 'Selected place does not include coordinates.');
  }

  const { city, postalCode } = extractAddressParts(data.addressComponents);

  return {
    configured: true,
    provider: 'google',
    placeId: data.id || placeId,
    formattedAddress: data.formattedAddress || data.displayName?.text || '',
    city: city || data.displayName?.text || data.formattedAddress || '',
    postalCode: postalCode || '',
    lat: Number(data.location.latitude),
    lng: Number(data.location.longitude),
    coordinates: [Number(data.location.longitude), Number(data.location.latitude)],
  };
};

const getCurrentLocationByIp = async (clientIp) => {
  try {
    const cleanIp =
      clientIp &&
      clientIp !== '::1' &&
      clientIp !== '127.0.0.1' &&
      !clientIp.startsWith('::ffff:127.')
        ? clientIp.replace('::ffff:', '')
        : '';
    const url = cleanIp
      ? `http://ip-api.com/json/${encodeURIComponent(cleanIp)}?fields=status,city,regionName,country,lat,lon`
      : 'http://ip-api.com/json/?fields=status,city,regionName,country,lat,lon';

    const res = await fetch(url);
    const data = await res.json();
    if (data?.status === 'success' && data.lat && data.lon) {
      const formattedAddress = [data.city, data.regionName, data.country]
        .filter(Boolean)
        .join(', ');
      return {
        detected: true,
        source: 'ip-geolocation',
        lat: Number(data.lat),
        lng: Number(data.lon),
        city: formattedAddress || data.city || 'Current Location',
      };
    }
  } catch {
    // ignore and return null
  }
  return null;
};

module.exports = {
  geocodeAddress,
  reverseGeocode,
  calculateDistanceKm,
  getCurrentLocationByIp,
  searchAddresses,
  getPlaceDetails,
};
