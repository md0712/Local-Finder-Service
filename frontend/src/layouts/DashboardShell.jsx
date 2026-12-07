import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Compass,
  Menu,
  X,
  LogOut,
  MessageSquare,
  Search,
  MapPin,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLocationContext } from '../hooks/useLocation';
import NotificationBell from '../components/notifications/NotificationBell';
import LocationMapModal from '../components/common/LocationMapModal';
import { getInitials } from '../utils/helpers';

const DashboardShell = ({ title, roleLabel, links = [], showBrowseServices = false }) => {
  const { user, logout } = useAuth();
  const { location } = useLocationContext();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);

  const isRootDashboard = pathname.endsWith('/dashboard');
  const currentLink = links.find((item) => item.to === pathname);
  const headerTitle = !isRootDashboard && currentLink?.label ? currentLink.label : title;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-base font-extrabold text-stone-900">
                Local<span className="text-teal-700">Finder</span>
              </span>
              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                {roleLabel}
              </p>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`
                }
              >
                {Icon && <Icon className="h-4 w-4 shrink-0" />}
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-stone-100 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-stone-50 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-xs font-bold text-white">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-stone-900">{user?.name}</p>
            <p className="truncate text-[11px] text-stone-500">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF9F6]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-stone-200 bg-white lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 bg-white shadow-xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-stone-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-3">
            {isRootDashboard ? (
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-xl p-2 text-stone-600 hover:bg-stone-100 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            ) : (
              <Link
                to={user?.role ? `/${user.role}/dashboard` : '/'}
                className="inline-flex items-center rounded-xl p-1.5 text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
                aria-label="Back to dashboard"
                title="Back to dashboard"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
            )}
            <h2 className="font-display text-base font-bold text-stone-900 sm:text-lg">
              {headerTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {showBrowseServices && (
              <Link to="/services" className="btn-secondary hidden px-3.5 py-1.5 text-xs sm:inline-flex">
                <Search className="h-3.5 w-3.5" /> Find Services
              </Link>
            )}
            <Link
              to={user?.role ? `/${user.role}/chat` : '/chat'}
              className="rounded-xl p-2 text-stone-600 transition hover:bg-stone-100 hover:text-teal-700"
              title="Messages"
            >
              <MessageSquare className="h-5 w-5" />
            </Link>
            <NotificationBell />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
      <LocationMapModal isOpen={mapOpen} onClose={() => setMapOpen(false)} />
    </div>
  );
};

export default DashboardShell;
