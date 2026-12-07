const http = require('http');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const { initSocket } = require('./config/socket');
const Category = require('./models/Category');
const seedAdmin = require('../../database/seeders/adminSeeder');
const seedCategories = require('../../database/seeders/categorySeeder');
const seedProvidersAndServices = require('../../database/seeders/serviceSeeder');

const PORT = process.env.PORT || 5000;

const autoSeedIfEmpty = async () => {
  if (process.env.NODE_ENV === 'production') return;
  const count = await Category.countDocuments();
  if (count === 0) {
    console.info('Empty database detected in dev mode; seeding demo data...');
    const { customer } = await seedAdmin();
    const categories = await seedCategories();
    await seedProvidersAndServices(categories, customer);
  }
};

const startServer = async () => {
  try {
    await connectDatabase();
    await autoSeedIfEmpty();

    const server = http.createServer(app);
    initSocket(server);

    server.listen(PORT, () => {
      console.info(`Local Service Finder API running on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      console.info('Shutting down gracefully...');
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
