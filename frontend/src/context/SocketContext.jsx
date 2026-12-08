import React, { createContext, useState, useEffect, useContext } from 'react';
import { io } from 'socket.io-client';
import { AuthContext } from './AuthContext';

export const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useContext(AuthContext);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const rawSocketUrl = import.meta.env.VITE_SOCKET_URL;
    const isLocalSocket =
      rawSocketUrl && /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(rawSocketUrl);
    const socketUrl =
      import.meta.env.PROD && isLocalSocket
        ? window.location.origin
        : rawSocketUrl || window.location.origin;
    const newSocket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated, token]);

  return <SocketContext.Provider value={{ socket }}>{children}</SocketContext.Provider>;
};
