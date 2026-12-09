import React from 'react';
import {
  LayoutDashboard,
  Users,
  UserCog,
  ShieldCheck,
  Grid,
  CalendarCheck,
  Star,
  BarChart3,
  MessageSquare,
  Settings,
} from 'lucide-react';
import DashboardShell from './DashboardShell';
import { useAuth } from '../hooks/useAuth';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/admins', label: 'Manage Admins', icon: UserCog, superAdminOnly: true },
  { to: '/admin/users', label: 'Manage Users', icon: Users, permission: 'manage_users' },
  { to: '/admin/providers', label: 'Verify Providers', icon: ShieldCheck, permission: 'manage_providers' },
  { to: '/admin/categories', label: 'Categories', icon: Grid, permission: 'manage_categories' },
  { to: '/admin/bookings', label: 'All Bookings', icon: CalendarCheck, permission: 'manage_bookings' },
  { to: '/admin/reviews', label: 'Reviews', icon: Star, permission: 'manage_reviews' },
  { to: '/admin/chat', label: 'Messages', icon: MessageSquare, permission: 'manage_support' },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3, permission: 'view_reports' },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const AdminLayout = () => {
  const { user } = useAuth();
  const isSuperAdmin = user?.adminRole === 'super_admin' || !user?.adminRole;
  const perms = user?.permissions || [];

  const visibleLinks = ADMIN_LINKS.filter((link) => {
    if (link.superAdminOnly) return isSuperAdmin;
    if (!link.permission || isSuperAdmin) return true;
    if (perms.length === 0) return true;
    return perms.includes(link.permission);
  });

  return (
    <DashboardShell
      title="Admin Console"
      roleLabel={user?.adminRole === 'super_admin' ? 'Super Administrator' : 'Administrator'}
      links={visibleLinks}
    />
  );
};

export default AdminLayout;
