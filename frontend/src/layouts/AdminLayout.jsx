import React from 'react';
import { LayoutDashboard, Users, ShieldCheck, Grid, CalendarCheck, Star, BarChart3, MessageSquare } from 'lucide-react';
import DashboardShell from './DashboardShell';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Manage Users', icon: Users },
  { to: '/admin/providers', label: 'Verify Providers', icon: ShieldCheck },
  { to: '/admin/categories', label: 'Categories', icon: Grid },
  { to: '/admin/bookings', label: 'All Bookings', icon: CalendarCheck },
  { to: '/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/admin/chat', label: 'Messages', icon: MessageSquare },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

const AdminLayout = () => {
  return (
    <DashboardShell
      title="Admin Console"
      roleLabel="Administrator"
      links={ADMIN_LINKS}
    />
  );
};

export default AdminLayout;
