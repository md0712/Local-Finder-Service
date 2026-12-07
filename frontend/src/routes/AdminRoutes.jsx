import React from 'react';
import { Route } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';
import AdminLayout from '../layouts/AdminLayout';
import AdminDashboard from '../dashboards/admin/AdminDashboard';
import ManageUsers from '../dashboards/admin/ManageUsers';
import ManageProviders from '../dashboards/admin/ManageProviders';
import ManageCategories from '../dashboards/admin/ManageCategories';
import ManageBookings from '../dashboards/admin/ManageBookings';
import ManageReviews from '../dashboards/admin/ManageReviews';
import Reports from '../dashboards/admin/Reports';
import Chat from '../pages/Chat';
import Notifications from '../pages/Notifications';

const AdminRoutes = (
  <Route
    path="/admin"
    element={
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminLayout />
      </ProtectedRoute>
    }
  >
    <Route path="dashboard" element={<AdminDashboard />} />
    <Route path="users" element={<ManageUsers />} />
    <Route path="providers" element={<ManageProviders />} />
    <Route path="categories" element={<ManageCategories />} />
    <Route path="bookings" element={<ManageBookings />} />
    <Route path="reviews" element={<ManageReviews />} />
    <Route path="reports" element={<Reports />} />
    <Route path="chat" element={<Chat />} />
    <Route path="notifications" element={<Notifications />} />
  </Route>
);

export default AdminRoutes;
