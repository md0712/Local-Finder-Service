const express = require('express');
const router = express.Router();
const {
  geocode,
  reverseGeocode,
  getCurrentLocation,
  searchLocations,
  getPlaceDetails,
} = require('../controllers/locationController');

router.get('/geocode', geocode);
router.get('/reverse', reverseGeocode);
router.post('/reverse', reverseGeocode);
router.get('/current', getCurrentLocation);
router.get('/search', searchLocations);
router.get('/place-details', getPlaceDetails);

module.exports = router;
