import React from 'react';
import { Route } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';
import CustomerLayout from '../layouts/CustomerLayout';
import CustomerDashboard from '../dashboards/customer/CustomerDashboard';
import CustomerBookings from '../dashboards/customer/CustomerBookings';
import CustomerProfile from '../dashboards/customer/CustomerProfile';
import Chat from '../pages/Chat';
import Notifications from '../pages/Notifications';

const CustomerRoutes = (
  <Route
    path="/customer"
    element={
      <ProtectedRoute allowedRoles={['customer']}>
        <CustomerLayout />
      </ProtectedRoute>
    }
  >
    <Route path="dashboard" element={<CustomerDashboard />} />
    <Route path="bookings" element={<CustomerBookings />} />
    <Route path="chat" element={<Chat />} />
    <Route path="notifications" element={<Notifications />} />
    <Route path="profile" element={<CustomerProfile />} />
  </Route>
);

export default CustomerRoutes;
