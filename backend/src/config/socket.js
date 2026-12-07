const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const registerChatSocket = require('../sockets/chatSocket');
const registerNotificationSocket = require('../sockets/notificationSocket');
const registerBookingSocket = require('../sockets/bookingSocket');

let ioInstance = null;

const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: [process.env.CLIENT_URL || 'http://localhost:5173', 'http://localhost:5173', 'http://localhost:5174'],
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
    if (!token) {
      return next(new Error('Authentication error: token missing'));
    }
    try {
      const secret = process.env.JWT_SECRET || 'dev_fallback_jwt_secret_change_in_prod';
      const decoded = jwt.verify(token, secret);
      socket.user = decoded;
      return next();
    } catch (err) {
      return next(new Error('Authentication error: invalid token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user?.id;
    if (userId) {
      socket.join(`user:${userId}`);
    }

    registerChatSocket(ioInstance, socket);
    registerNotificationSocket(ioInstance, socket);
    registerBookingSocket(ioInstance, socket);
  });

  return ioInstance;
};

const getIO = () => ioInstance;

module.exports = { initSocket, getIO };
