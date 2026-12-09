const toRadians = (deg) => (deg * Math.PI) / 180;

const calculateDistanceKm = (coords1, coords2) => {
  if (!Array.isArray(coords1) || !Array.isArray(coords2)) return null;
  const [lng1, lat1] = coords1.map(Number);
  const [lng2, lat2] = coords2.map(Number);
  if ([lng1, lat1, lng2, lat2].some((v) => Number.isNaN(v))) return null;

  const R = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
};

module.exports = { calculateDistanceKm };
