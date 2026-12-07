import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Edit3 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getInitials } from '../utils/helpers';

const MyProfile = () => {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="card-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-xl font-bold text-white">
            {getInitials(user.name)}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{user.name}</h1>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              {user.role}
            </p>
          </div>
        </div>
        <Link to="/profile/edit" className="btn-secondary text-xs">
          <Edit3 className="h-4 w-4" /> Edit Profile
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <Mail className="h-3.5 w-3.5" /> Email
          </p>
          <p className="mt-1 text-sm font-medium text-slate-800">{user.email}</p>
        </div>

        <div className="rounded-xl bg-slate-50 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <Phone className="h-3.5 w-3.5" /> Phone
          </p>
          <p className="mt-1 text-sm font-medium text-slate-800">{user.phone}</p>
        </div>

        <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <MapPin className="h-3.5 w-3.5" /> Address
          </p>
          <p className="mt-1 text-sm font-medium text-slate-800">
            {[user.address?.street, user.address?.city, user.address?.state]
              .filter(Boolean)
              .join(', ') || 'Not specified'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
