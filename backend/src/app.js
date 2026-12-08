const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const corsOptions = require('./config/cors');
const { connectDatabase } = require('./config/database');
const mongoose = require('mongoose');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const providerRoutes = require('./routes/providerRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const locationRoutes = require('./routes/locationRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const messageRoutes = require('./routes/messageRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
app.set('trust proxy', 1);

// Security & Core Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Serve uploaded files
app.use('/uploads', express.static(path.resolve(__dirname, '../../uploads')));

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Local Service Finder API is running',
    health: '/api/health',
  });
});

// Health check (before DB middleware so diagnostics work even if DB is unconfigured)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    dbConfigured: Boolean(process.env.MONGODB_URI || process.env.MONGO_URI),
    dbReadyState: mongoose.connection.readyState,
    timestamp: new Date().toISOString(),
  });
});

// Dedicated database health check (does not expose credentials)
app.get('/api/health/db', async (req, res) => {
  try {
    await connectDatabase();
    await mongoose.connection.db.admin().ping();
    return res.status(200).json({
      success: true,
      database: 'connected',
      readyState: mongoose.connection.readyState,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[GET /api/health/db] Database health check failed:', err.message);
    return res.status(503).json({
      success: false,
      database: 'disconnected',
      readyState: mongoose.connection.readyState,
      message: 'Database connection unavailable',
    });
  }
});

// Apply rate limiter to API routes
app.use('/api', apiLimiter);

// Ensure database connection in serverless environments (e.g. Vercel)
let dbConnectPromise = null;
app.use('/api', async (req, res, next) => {
  if (
    req.path.startsWith('/locations') ||
    mongoose.connection.readyState === 1 ||
    process.env.NODE_ENV === 'test'
  ) {
    return next();
  }
  try {
    if (!dbConnectPromise) {
      dbConnectPromise = connectDatabase().catch((err) => {
        dbConnectPromise = null;
        throw err;
      });
    }
    await dbConnectPromise;
    next();
  } catch (err) {
    next(err);
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/providers', providerRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);

// Error Handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
