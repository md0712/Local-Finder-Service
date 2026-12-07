import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { providerService } from '../services/providerService';
import { serviceService } from '../services/serviceService';
import Button from '../components/common/Button';
import { getErrorMessage } from '../utils/helpers';

const Register = () => {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'provider' ? 'provider' : 'customer';

  const { register, setAuthFromResponse } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    businessName: '',
    experienceYears: '2',
    hourlyRate: '350',
    skills: '',
    categoryId: '',
    city: 'Bengaluru',
  });

  const fetchCategories = () => {
    setLoadingCategories(true);
    setCategoryError('');
    serviceService
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => setCategoryError('Unable to load service categories. Please retry.'))
      .finally(() => setLoadingCategories(false));
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (role === 'provider' && !form.categoryId) {
      toast.error('Please select a service category for your business.');
      return;
    }
    setLoading(true);
    try {
      if (role === 'customer') {
        await register({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          role: 'customer',
          address: { city: form.city },
        });
        toast.success('Customer account created!');
        navigate('/customer/dashboard');
      } else {
        const data = await providerService.registerProvider({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          businessName: form.businessName || `${form.name} Services`,
          experienceYears: Number(form.experienceYears || 0),
          hourlyRate: Number(form.hourlyRate || 300),
          skills: form.skills,
          categories: form.categoryId ? [form.categoryId] : [],
          address: { city: form.city },
        });
        await setAuthFromResponse(data);
        toast.success('Provider registered! Awaiting admin verification.');
        navigate('/provider/dashboard');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-surface p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-slate-900">Create your account</h1>
      <p className="mt-1 text-sm text-slate-500">Join as a customer or service professional.</p>

      <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setRole('customer')}
          className={`rounded-lg py-2 text-xs font-bold transition ${
            role === 'customer' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
          }`}
        >
          Customer
        </button>
        <button
          type="button"
          onClick={() => setRole('provider')}
          className={`rounded-lg py-2 text-xs font-bold transition ${
            role === 'provider' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
          }`}
        >
          Service Provider
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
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
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">City</label>
            <input
              type="text"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        {role === 'provider' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Business Name</label>
                <input
                  type="text"
                  placeholder="e.g. VoltCare Electricals"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Experience (yrs)</label>
                <input
                  type="number"
                  min="0"
                  value={form.experienceYears}
                  onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="provider-category"
                className="mb-1 block text-xs font-semibold text-slate-600"
              >
                Service Category <span className="text-rose-500">*</span>
              </label>
              <select
                id="provider-category"
                required={role === 'provider'}
                disabled={loadingCategories}
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="input-field"
              >
                <option value="">
                  {loadingCategories
                    ? 'Loading categories...'
                    : 'Select your business category (e.g. AC Technicians, Plumbers)'}
                </option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {categoryError && (
                <p className="mt-1 text-xs text-rose-600">
                  {categoryError}{' '}
                  <button
                    type="button"
                    onClick={fetchCategories}
                    className="font-semibold underline"
                  >
                    Retry
                  </button>
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Skills (comma-separated)
              </label>
              <input
                type="text"
                placeholder="Wiring, Fan Install, MCB Repair"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                className="input-field"
              />
            </div>
          </>
        )}

        <Button type="submit" loading={loading} className="w-full">
          Create {role === 'provider' ? 'Provider' : 'Customer'} Account
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-blue-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default Register;
