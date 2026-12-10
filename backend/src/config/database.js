const mongoose = require('mongoose');

let memoryServer = null;

const getMongoUri = () => {
  let raw = (process.env.MONGODB_URI || process.env.MONGO_URI || '').trim();
  raw = raw.replace(/^(MONGODB_URI|MONGO_URI)\s*=\s*/i, '').trim();
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  return raw;
};

const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (mongoose.connection.readyState === 2) {
    return mongoose.connection.asPromise();
  }

  const configuredUri = getMongoUri();
  if (!configuredUri && process.env.VERCEL) {
    throw new Error(
      'MONGODB_URI (or MONGO_URI) environment variable is not set in Vercel Project Settings.'
    );
  }

  const uri = configuredUri || 'mongodb://127.0.0.1:27017/local_service_finder';
  const useMemoryDb = process.env.USE_MEMORY_DB === 'true';

  if (useMemoryDb && process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.info(`MongoDB connected (in-memory dev mode): ${memUri}`);
    return mongoose.connection;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      family: 4,
      maxPoolSize: 10,
    });
    console.info(`MongoDB connected: ${mongoose.connection.host}`);
    return mongoose.connection;
  } catch (err) {
    if (process.env.NODE_ENV === 'development' && !process.env.VERCEL) {
      console.warn(`Could not connect to MongoDB (${err.message}). Starting in-memory fallback...`);
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      await mongoose.connect(memUri);
      console.info(`MongoDB connected (in-memory dev fallback): ${memUri}`);
      return mongoose.connection;
    }
    throw err;
  }
};

const disconnectDatabase = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = { connectDatabase, disconnectDatabase };
