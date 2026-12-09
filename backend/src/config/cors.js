const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  process.env.URL || null,
  process.env.DEPLOY_PRIME_URL || null,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : null,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
].filter(Boolean);

const isTrustedOrigin = (origin) => {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  return /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(vercel\.app|netlify\.app)$/i.test(origin);
};

const corsOptions = {
  origin: (origin, callback) => {
    if (isTrustedOrigin(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS policy blocked origin: ${origin}`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

module.exports = corsOptions;
