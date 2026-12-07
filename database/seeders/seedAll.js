const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../backend/.env') });

const { connectDatabase, disconnectDatabase } = require('../../backend/src/config/database');
const seedAdmin = require('./adminSeeder');
const seedCategories = require('./categorySeeder');
const seedProvidersAndServices = require('./serviceSeeder');

const runSeed = async () => {
  try {
    await connectDatabase();
    const { customer } = await seedAdmin();
    const categories = await seedCategories();
    await seedProvidersAndServices(categories, customer);
    console.info('Database seeding completed successfully.');
  } catch (err) {
    console.error('Database seeding failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
};

runSeed();
