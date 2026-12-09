const registerNotificationSocket = (io, socket) => {
  socket.on('notifications:subscribe', () => {
    if (socket.user?.id) {
      socket.join(`user:${socket.user.id}`);
    }
  });
};

module.exports = registerNotificationSocket;
