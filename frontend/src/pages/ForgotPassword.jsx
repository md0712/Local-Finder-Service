import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import Button from '../components/common/Button';
import { getErrorMessage } from '../utils/helpers';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await authService.forgotPassword(email);
      toast.success(data.message);
      if (data.devResetToken) setDevToken(data.devResetToken);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-surface p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-slate-900">Forgot Password</h1>
      <p className="mt-1 text-sm text-slate-500">Enter your email to receive a password reset link.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <input
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input-field"
        />
        <Button type="submit" loading={loading} className="w-full">
          Send Reset Link
        </Button>
      </form>

      {devToken && (
        <div className="mt-4 rounded-xl bg-blue-50 p-3 text-xs text-blue-800">
          Dev mode reset link:{' '}
          <Link to={`/reset-password/${devToken}`} className="font-bold underline">
            Reset Password Now
          </Link>
        </div>
      )}

      <p className="mt-5 text-center text-sm text-slate-500">
        <Link to="/login" className="font-semibold text-blue-600 hover:underline">
          Back to Sign In
        </Link>
      </p>
    </div>
  );
};

export default ForgotPassword;
