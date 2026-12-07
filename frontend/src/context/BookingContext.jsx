import React, { createContext, useState, useCallback, useContext } from 'react';
import { bookingService } from '../services/bookingService';
import { AuthContext } from './AuthContext';

export const BookingContext = createContext(null);

export const BookingProvider = ({ children }) => {
  const { isAuthenticated } = useContext(AuthContext);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchBookings = useCallback(
    async (statusFilter) => {
      if (!isAuthenticated) return [];
      setLoading(true);
      try {
        const data = await bookingService.getMyBookings(
          statusFilter ? { status: statusFilter } : undefined
        );
        setBookings(data.bookings || []);
        return data.bookings || [];
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated]
  );

  return (
    <BookingContext.Provider value={{ bookings, setBookings, loading, fetchBookings }}>
      {children}
    </BookingContext.Provider>
  );
};
