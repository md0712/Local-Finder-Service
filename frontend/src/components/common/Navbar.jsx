import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Compass,
  MessageSquare,
  LogOut,
  LayoutDashboard,
  User,
  Bell,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import NotificationBell from '../notifications/NotificationBell';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'provider'
      ? '/provider/dashboard'
      : '/customer/dashboard';

  const chatPath = user?.role ? `/${user.role}/chat` : '/chat';
  const notificationsPath = user?.role ? `/${user.role}/notifications` : '/notifications';

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-teal-50 font-semibold text-teal-800'
        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF9F6]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-stone-900">
              Local<span className="text-teal-700">Finder</span>
            </span>
          </Link>
        </div>

        <nav className="hidden items-center gap-1 lg:flex">
          <NavLink to="/" className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/services" className={navLinkClass}>
            Explore Services
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
        </nav>

        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          {isAuthenticated ? (
            <>
              <Link
                to={chatPath}
                className="rounded-xl p-2 text-stone-600 transition hover:bg-stone-100 hover:text-teal-700"
                title="Messages"
              >
                <MessageSquare className="h-5 w-5" />
              </Link>
              <NotificationBell />
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-800 shadow-sm transition hover:border-teal-300 hover:bg-stone-50"
              >
                <LayoutDashboard className="h-4 w-4 text-teal-700" />
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="rounded-xl p-2 text-stone-500 transition hover:bg-rose-50 hover:text-rose-600"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary whitespace-nowrap py-2">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary whitespace-nowrap py-2">
                Get Started
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          {isAuthenticated && <NotificationBell />}
          <button
            className="rounded-xl p-2 text-stone-600 hover:bg-stone-100"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink to="/" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/services" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Explore Services
            </NavLink>
            <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Contact
            </NavLink>
            <hr className="my-2 border-stone-100" />
            {isAuthenticated ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50"
                >
                  <User className="h-4 w-4" /> Dashboard ({user?.name})
                </Link>
                <Link
                  to={chatPath}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
                >
                  <MessageSquare className="h-4 w-4" /> Messages
                </Link>
                <Link
                  to={notificationsPath}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
                >
                  <Bell className="h-4 w-4" /> Notifications
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary flex-1 text-center"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary flex-1 text-center"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
