const registerBookingSocket = (io, socket) => {
  socket.on('booking:join', ({ bookingId }) => {
    if (bookingId) {
      socket.join(`booking:${bookingId}`);
    }
  });
};

module.exports = registerBookingSocket;
