import React from 'react';
import { LayoutDashboard, CalendarCheck, User, MessageSquare, Bell } from 'lucide-react';
import DashboardShell from './DashboardShell';

const CUSTOMER_LINKS = [
  { to: '/customer/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/customer/bookings', label: 'My Bookings', icon: CalendarCheck },
  { to: '/customer/chat', label: 'Messages', icon: MessageSquare },
  { to: '/customer/notifications', label: 'Notifications', icon: Bell },
  { to: '/customer/profile', label: 'Profile', icon: User },
];

const CustomerLayout = () => {
  return (
    <DashboardShell
      title="Customer Dashboard"
      roleLabel="Customer Portal"
      links={CUSTOMER_LINKS}
      showBrowseServices
    />
  );
};

export default CustomerLayout;
