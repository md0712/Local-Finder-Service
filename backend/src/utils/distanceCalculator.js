/**
 * Haversine formula to calculate distance between two [longitude, latitude] coordinates in km.
 */
const calculateDistanceKm = (coords1, coords2) => {
  if (!Array.isArray(coords1) || !Array.isArray(coords2) || coords1.length < 2 || coords2.length < 2) {
    return null;
  }

  const [lon1, lat1] = coords1.map(Number);
  const [lon2, lat2] = coords2.map(Number);

  if ([lon1, lat1, lon2, lat2].some((v) => Number.isNaN(v))) {
    return null;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
};

module.exports = { calculateDistanceKm };
