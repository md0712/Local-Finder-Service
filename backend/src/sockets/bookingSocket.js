const registerBookingSocket = (io, socket) => {
  socket.on('booking:watch', ({ bookingId }) => {
    if (bookingId) {
      socket.join(`booking:${bookingId}`);
    }
  });
};

module.exports = registerBookingSocket;
