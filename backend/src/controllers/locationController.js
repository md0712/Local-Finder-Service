const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const mapService = require('../services/mapService');

const parseAndValidateCoords = (latRaw, lngRaw) => {
  if (latRaw === undefined || lngRaw === undefined || latRaw === '' || lngRaw === '') {
    throw new ApiError(400, 'lat and lng parameters are required');
  }
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new ApiError(400, 'Invalid coordinates: lat must be [-90, 90] and lng must be [-180, 180]');
  }
  return { lat, lng };
};

// GET /api/locations/geocode?address=...
const geocode = asyncHandler(async (req, res) => {
  const { address } = req.query;
  if (!address || !String(address).trim()) {
    throw new ApiError(400, 'Address query parameter is required');
  }

  const result = await mapService.geocodeAddress(String(address).trim());
  res.status(200).json({ success: true, ...result });
});

// GET /api/locations/reverse?lat=...&lng=...  (also supports POST body { lat, lng })
const reverseGeocode = asyncHandler(async (req, res) => {
  const latRaw = req.method === 'POST' ? req.body?.lat : req.query?.lat;
  const lngRaw = req.method === 'POST' ? req.body?.lng : req.query?.lng;

  const { lat, lng } = parseAndValidateCoords(latRaw, lngRaw);
  const result = await mapService.reverseGeocode(lat, lng);

  res.status(200).json({
    success: true,
    ...result,
    lat,
    lng,
  });
});

// GET /api/locations/search?q=...&sessionToken=...
const searchLocations = asyncHandler(async (req, res) => {
  const { q, sessionToken } = req.query;
  if (!q || String(q).trim().length < 2) {
    return res.status(200).json({ success: true, suggestions: [] });
  }
  const suggestions = await mapService.searchAddresses(q, sessionToken);
  return res.status(200).json({ success: true, suggestions });
});

// GET /api/locations/current
const getCurrentLocation = asyncHandler(async (req, res) => {
  const forwarded = req.headers['x-forwarded-for'];
  const clientIp = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.ip;
  const result = await mapService.getCurrentLocationByIp(clientIp);
  if (!result) {
    return res.status(200).json({
      success: false,
      detected: false,
      isApproximate: true,
      message: 'Could not detect approximate location from IP',
    });
  }
  return res.status(200).json({
    success: true,
    isApproximate: true,
    ...result,
  });
});

// GET /api/locations/place-details?placeId=...&sessionToken=...
const getPlaceDetails = asyncHandler(async (req, res) => {
  const { placeId, sessionToken } = req.query;
  const result = await mapService.getPlaceDetails(placeId, sessionToken);
  return res.status(200).json({ success: true, ...result });
});

module.exports = {
  geocode,
  reverseGeocode,
  getCurrentLocation,
  searchLocations,
  getPlaceDetails,
};
