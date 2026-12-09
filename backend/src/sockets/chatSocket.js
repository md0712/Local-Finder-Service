const registerChatSocket = (io, socket) => {
  socket.on('chat:join', ({ peerId, bookingId }) => {
    if (!socket.user?.id) return;
    if (bookingId) {
      socket.join(`booking:${bookingId}`);
    }
    if (peerId) {
      const room = [String(socket.user.id), String(peerId)].sort().join(':');
      socket.join(`chat:${room}`);
    }
  });
};

module.exports = registerChatSocket;
