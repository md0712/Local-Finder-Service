import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { providerService } from '../../services/providerService';
import Button from '../../components/common/Button';
import { getErrorMessage } from '../../utils/helpers';

const ProviderSettings = () => {
  const { providerProfile, refreshUser } = useAuth();
  const [form, setForm] = useState({
    businessName: providerProfile?.businessName || '',
    bio: providerProfile?.bio || '',
    hourlyRate: providerProfile?.hourlyRate || 300,
    experienceYears: providerProfile?.experienceYears || 0,
    serviceRadiusKm: providerProfile?.serviceRadiusKm || 15,
    isAvailable: providerProfile?.isAvailable ?? true,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await providerService.updateProfile({
        businessName: form.businessName,
        bio: form.bio,
        hourlyRate: Number(form.hourlyRate),
        experienceYears: Number(form.experienceYears),
        serviceRadiusKm: Number(form.serviceRadiusKm),
      });
      await providerService.updateAvailability({ isAvailable: form.isAvailable });
      await refreshUser();
      toast.success('Provider settings updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-surface p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-slate-900">Provider Settings</h1>
      <form onSubmit={handleSave} className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Business Name</label>
          <input
            type="text"
            value={form.businessName}
            onChange={(e) => setForm({ ...form, businessName: e.target.value })}
            className="input-field"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Bio</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Hourly Rate (INR)</label>
            <input
              type="number"
              value={form.hourlyRate}
              onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Experience (yrs)</label>
            <input
              type="number"
              value={form.experienceYears}
              onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Radius (km)</label>
            <input
              type="number"
              value={form.serviceRadiusKm}
              onChange={(e) => setForm({ ...form, serviceRadiusKm: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 pt-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={form.isAvailable}
            onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
            className="h-4 w-4 rounded accent-blue-600"
          />
          Currently accepting new booking requests
        </label>

        <Button type="submit" loading={saving}>
          Save Settings
        </Button>
      </form>
    </div>
  );
};

export default ProviderSettings;
