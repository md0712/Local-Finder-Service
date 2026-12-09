const http = require('http');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const { initSocket } = require('./config/socket');
const { seedAll } = require('./seed/seedData');

const PORT = process.env.PORT || 8000;

const startServer = async () => {
  try {
    await connectDatabase();
    if (process.env.NODE_ENV !== 'production') {
      await seedAll();
    }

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
