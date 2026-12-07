import React from 'react';
import { Route } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';
import ProviderLayout from '../layouts/ProviderLayout';
import ProviderDashboard from '../dashboards/provider/ProviderDashboard';
import ManageBookings from '../dashboards/provider/ManageBookings';
import ManageServices from '../dashboards/provider/ManageServices';
import Earnings from '../dashboards/provider/Earnings';
import ProviderReviews from '../dashboards/provider/ProviderReviews';
import ProviderSettings from '../dashboards/provider/ProviderSettings';
import Chat from '../pages/Chat';
import Notifications from '../pages/Notifications';

const ProviderRoutes = (
  <Route
    path="/provider"
    element={
      <ProtectedRoute allowedRoles={['provider']}>
        <ProviderLayout />
      </ProtectedRoute>
    }
  >
    <Route path="dashboard" element={<ProviderDashboard />} />
    <Route path="bookings" element={<ManageBookings />} />
    <Route path="services" element={<ManageServices />} />
    <Route path="earnings" element={<Earnings />} />
    <Route path="reviews" element={<ProviderReviews />} />
    <Route path="chat" element={<Chat />} />
    <Route path="notifications" element={<Notifications />} />
    <Route path="settings" element={<ProviderSettings />} />
  </Route>
);

export default ProviderRoutes;
