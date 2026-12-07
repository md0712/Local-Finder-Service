import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/common/Button';
import { getErrorMessage } from '../utils/helpers';

const DEMO_ACCOUNTS = [
  {
    label: 'Customer',
    email: 'customer@demo.com',
    password: 'CustomerPassword123!',
  },
  {
    label: 'Provider',
    email: 'rajesh.electric@demo.com',
    password: 'ProviderPassword123!',
  },
  {
    label: 'Admin',
    email: 'admin@localservicefinder.com',
    password: 'AdminPassword123!',
  },
];

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const performLogin = async (credentials) => {
    setLoading(true);
    try {
      const data = await login(credentials);
      toast.success(`Welcome back, ${data.user.name}!`);
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else if (data.user.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (data.user.role === 'provider') {
        navigate('/provider/dashboard');
      } else {
        navigate('/customer/dashboard');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid credentials'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(form);
  };

  const handleQuickLogin = async (account) => {
    setForm({ email: account.email, password: account.password });
    await performLogin({ email: account.email, password: account.password });
  };

  return (
    <div className="card-surface p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-stone-900">Sign in to your account</h1>
      <p className="mt-1 text-sm text-stone-500">Access your bookings, messages, and dashboard.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-stone-600">Email Address</label>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="input-field"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-stone-600">Password</label>
            <Link to="/forgot-password" className="text-xs font-semibold text-teal-700 hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input-field pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" loading={loading} className="w-full">
          Sign In
        </Button>
      </form>

      <div className="mt-5 rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5">
        <p className="mb-2 text-xs font-bold text-stone-700">Quick Demo Login Shortcuts:</p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.label}
              type="button"
              disabled={loading}
              onClick={() => handleQuickLogin(acc)}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-semibold text-teal-800 shadow-sm transition hover:border-teal-400 hover:bg-teal-50 disabled:opacity-50"
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-stone-500">
        Don't have an account?{' '}
        <Link to="/register" className="font-semibold text-teal-700 hover:underline">
          Create account
        </Link>
      </p>
    </div>
  );
};

export default Login;
