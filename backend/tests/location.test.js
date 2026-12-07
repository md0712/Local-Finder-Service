const request = require('supertest');
const app = require('../src/app');
const mapService = require('../src/services/mapService');

describe('Location API', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rejects missing or invalid coordinates on /api/locations/reverse', async () => {
    const missingRes = await request(app).get('/api/locations/reverse');
    expect(missingRes.statusCode).toBe(400);

    const outOfRangeRes = await request(app).get('/api/locations/reverse?lat=999&lng=80');
    expect(outOfRangeRes.statusCode).toBe(400);

    const nanRes = await request(app).get('/api/locations/reverse?lat=abc&lng=80');
    expect(nanRes.statusCode).toBe(400);
  });

  it('accepts valid coordinates including 0,0 on GET and POST /api/locations/reverse', async () => {
    jest.spyOn(mapService, 'reverseGeocode').mockResolvedValue({
      configured: true,
      provider: 'mock',
      formattedAddress: 'Adyar, Chennai',
    });

    const getRes = await request(app).get('/api/locations/reverse?lat=13.0012&lng=80.2565');
    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.formattedAddress).toBe('Adyar, Chennai');
    expect(getRes.body.lat).toBe(13.0012);
    expect(getRes.body.lng).toBe(80.2565);

    const postRes = await request(app)
      .post('/api/locations/reverse')
      .send({ lat: 0, lng: 0 });
    expect(postRes.statusCode).toBe(200);
    expect(postRes.body.lat).toBe(0);
    expect(postRes.body.lng).toBe(0);
  });

  it('geocodes an address and marks IP fallback as approximate', async () => {
    jest.spyOn(mapService, 'geocodeAddress').mockResolvedValue({
      configured: true,
      formattedAddress: 'Chennai, Tamil Nadu, India',
      coordinates: [80.2707, 13.0827],
    });

    const geoRes = await request(app).get('/api/locations/geocode?address=chennai');
    expect(geoRes.statusCode).toBe(200);
    expect(geoRes.body.coordinates).toEqual([80.2707, 13.0827]);

    jest.spyOn(mapService, 'getCurrentLocationByIp').mockResolvedValue({
      detected: true,
      source: 'ip-geolocation',
      lat: 13.0895,
      lng: 80.2739,
      city: 'Chennai, Tamil Nadu, India',
    });

    const ipRes = await request(app).get('/api/locations/current');
    expect(ipRes.statusCode).toBe(200);
    expect(ipRes.body.isApproximate).toBe(true);
    expect(ipRes.body.city).toBe('Chennai, Tamil Nadu, India');
  });
});
