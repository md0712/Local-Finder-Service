import React from 'react';
import { LayoutDashboard, CalendarCheck, Wrench, Wallet, Star, Settings, MessageSquare } from 'lucide-react';
import DashboardShell from './DashboardShell';

const PROVIDER_LINKS = [
  { to: '/provider/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/provider/bookings', label: 'Manage Bookings', icon: CalendarCheck },
  { to: '/provider/services', label: 'My Services', icon: Wrench },
  { to: '/provider/earnings', label: 'Earnings', icon: Wallet },
  { to: '/provider/reviews', label: 'Reviews', icon: Star },
  { to: '/provider/chat', label: 'Messages', icon: MessageSquare },
  { to: '/provider/settings', label: 'Settings', icon: Settings },
];

const ProviderLayout = () => {
  return (
    <DashboardShell
      title="Provider Dashboard"
      roleLabel="Provider Portal"
      links={PROVIDER_LINKS}
    />
  );
};

export default ProviderLayout;
