import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Settings,
  User,
  Shield,
  Users,
  CalendarCheck,
  CreditCard,
  Bell,
  MessageSquare,
  Lock,
  Palette,
  Grid,
  Server,
  Save,
  RotateCcw,
  Download,
  Upload,
  Plus,
  Trash2,
  Edit3,
  AlertTriangle,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { categoryService } from '../../services/categoryService';
import { userService } from '../../services/userService';
import { useAuth } from '../../hooks/useAuth';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatDate';
import { getErrorMessage } from '../../utils/helpers';

const SECTIONS = [
  { id: 'general', label: 'General Settings', icon: Settings },
  { id: 'profile', label: 'Admin Profile', icon: User },
  { id: 'rolesMatrix', label: 'Roles & Permissions', icon: Shield, superAdminOnly: true },
  { id: 'userProvider', label: 'User & Provider Settings', icon: Users },
  { id: 'booking', label: 'Booking Settings', icon: CalendarCheck },
  { id: 'payment', label: 'Payment Settings', icon: CreditCard, superAdminOnly: true },
  { id: 'notifications', label: 'Notification Settings', icon: Bell },
  { id: 'messaging', label: 'Messaging Settings', icon: MessageSquare },
  { id: 'security', label: 'Security Settings', icon: Lock, superAdminOnly: true },
  { id: 'appearance', label: 'Appearance Settings', icon: Palette },
  { id: 'categories', label: 'Service Categories', icon: Grid },
  { id: 'system', label: 'System & Backup', icon: Server, superAdminOnly: true },
];

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  booking_manager: 'Booking Manager',
  provider_manager: 'Provider Manager',
  customer_support: 'Support Manager',
  finance_manager: 'Finance Manager',
};

const PERM_KEYS = ['view', 'create', 'edit', 'delete', 'approve'];

const ToggleSwitch = ({ checked, onChange, disabled = false, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={Boolean(checked)}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
      checked ? 'bg-teal-700' : 'bg-stone-300'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

const ToggleRow = ({ title, description, checked, onChange, disabled = false }) => (
  <div className="flex items-center justify-between gap-4 py-3.5">
    <div className="min-w-0">
      <p className="text-sm font-semibold text-stone-900">{title}</p>
      {description && <p className="mt-0.5 text-xs text-stone-500">{description}</p>}
    </div>
    <ToggleSwitch checked={checked} onChange={onChange} disabled={disabled} label={title} />
  </div>
);

const AdminSettings = () => {
  const { user, refreshUser } = useAuth();
  const isSuperAdmin = user?.adminRole === 'super_admin' || !user?.adminRole;

  const [activeSection, setActiveSection] = useState('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [savedSettings, setSavedSettings] = useState(null);
  const [formSettings, setFormSettings] = useState(null);
  const [storageStats, setStorageStats] = useState({});
  const [recentLogs, setRecentLogs] = useState([]);

  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    phone: '',
    avatar: '',
    currentPassword: '',
    newPassword: '',
  });

  const [gatewayKeyInput, setGatewayKeyInput] = useState('');
  const [categories, setCategories] = useState([]);
  const [catForm, setCatForm] = useState({ id: null, name: '', icon: 'Wrench', description: '' });
  const [confirmSaveModal, setConfirmSaveModal] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, catRes] = await Promise.all([
        adminService.getSettings(),
        categoryService.getCategories({ includeInactive: true }),
      ]);
      const s = settingsRes.settings;
      setSavedSettings(s);
      setFormSettings(JSON.parse(JSON.stringify(s)));
      setStorageStats(settingsRes.storageStats || {});
      setRecentLogs(settingsRes.recentLogs || []);
      setCategories(catRes.categories || []);
      setProfileForm({
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        avatar: user?.avatar || '',
        currentPassword: '',
        newPassword: '',
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user?.avatar, user?.email, user?.name, user?.phone]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateField = (section, field, value) => {
    setFieldErrors((prev) => ({ ...prev, [`${section}.${field}`]: '' }));
    setFormSettings((prev) => ({
      ...prev,
      [section]: {
        ...(prev?.[section] || {}),
        [field]: value,
      },
    }));
  };

  const validateSection = (section) => {
    const errors = {};
    const sec = formSettings?.[section] || {};

    if (section === 'general') {
      if (!String(sec.appName || '').trim()) {
        errors['general.appName'] = 'Application name is required';
      }
      if (sec.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sec.contactEmail)) {
        errors['general.contactEmail'] = 'Enter a valid email address';
      }
      if (sec.websiteUrl && !/^https?:\/\/.+/.test(sec.websiteUrl)) {
        errors['general.websiteUrl'] = 'URL must start with http:// or https://';
      }
    }
    if (section === 'payment') {
      const comm = Number(sec.platformCommissionPercent);
      if (Number.isNaN(comm) || comm < 0 || comm > 50) {
        errors['payment.platformCommissionPercent'] = 'Commission must be between 0% and 50%';
      }
    }
    if (section === 'security') {
      const minLen = Number(sec.minPasswordLength);
      if (Number.isNaN(minLen) || minLen < 6 || minLen > 32) {
        errors['security.minPasswordLength'] = 'Must be between 6 and 32 characters';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCancelSection = (section) => {
    if (!savedSettings) return;
    setFieldErrors({});
    setFormSettings((prev) => ({
      ...prev,
      [section]: JSON.parse(JSON.stringify(savedSettings[section] || {})),
    }));
    setGatewayKeyInput('');
    toast.success('Reverted unsaved changes');
  };

  const saveSection = async (section) => {
    if (!formSettings) return;
    setSaving(true);
    try {
      const payload = { ...(formSettings[section] || {}) };
      if (section === 'payment' && gatewayKeyInput.trim()) {
        payload.gatewayKey = gatewayKeyInput.trim();
      }
      const res = await adminService.updateSettingsSection(section, payload);
      setSavedSettings(res.settings);
      setFormSettings(JSON.parse(JSON.stringify(res.settings)));
      setGatewayKeyInput('');
      toast.success('Settings saved to database');
      setConfirmSaveModal(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWithConfirm = (section, sensitiveMessage) => {
    if (!validateSection(section)) {
      toast.error('Please fix the highlighted validation errors');
      return;
    }
    if (sensitiveMessage) {
      setConfirmSaveModal({ section, message: sensitiveMessage });
    } else {
      saveSection(section);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userService.updateProfile({
        name: profileForm.name,
        email: profileForm.email,
        phone: profileForm.phone,
        avatar: profileForm.avatar,
      });
      toast.success('Admin profile updated');
      setProfileForm((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      if (refreshUser) await refreshUser();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return toast.error('Category name is required');
    setSaving(true);
    try {
      if (catForm.id) {
        await categoryService.updateCategory(catForm.id, {
          name: catForm.name,
          icon: catForm.icon,
          description: catForm.description,
        });
        toast.success('Category updated');
      } else {
        await categoryService.createCategory({
          name: catForm.name,
          icon: catForm.icon,
          description: catForm.description,
        });
        toast.success('Category created');
      }
      setCatForm({ id: null, name: '', icon: 'Wrench', description: '' });
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCategory = async (cat) => {
    try {
      await categoryService.updateCategory(cat._id, { isActive: !cat.isActive });
      toast.success(`Category ${!cat.isActive ? 'activated' : 'deactivated'}`);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm('Delete this service category?')) return;
    try {
      await categoryService.deleteCategory(catId);
      toast.success('Category deleted');
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDownloadBackup = async () => {
    try {
      const res = await adminService.getSettings();
      const blob = new Blob([JSON.stringify(res.settings, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lsf-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Database backup exported');
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleRestoreFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const backup = JSON.parse(text);
      if (!window.confirm('Restore platform settings from this backup file?')) return;
      const res = await adminService.updateSettingsSection('general', backup.general || backup);
      setSavedSettings(res.settings);
      setFormSettings(JSON.parse(JSON.stringify(res.settings)));
      toast.success('Settings restored from backup');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      e.target.value = '';
    }
  };

  if (loading || !formSettings) return <Loader text="Loading admin settings..." />;

  const visibleSections = SECTIONS.filter((s) => !s.superAdminOnly || isSuperAdmin);

  const renderActionFooter = (section, sensitiveMessage = null) => (
    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-stone-200 pt-5">
      <button
        type="button"
        onClick={() => handleCancelSection(section)}
        className="btn-secondary h-10 px-4 text-xs"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Cancel / Reset
      </button>
      <button
        type="button"
        disabled={saving}
        onClick={() => handleSaveWithConfirm(section, sensitiveMessage)}
        className="btn-primary h-10 px-4 text-xs"
      >
        <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900">Admin Settings</h1>
        <p className="mt-1 text-sm text-stone-500">
          Configure platform rules, security, appearance, payments, notifications, and system backups.
        </p>
      </div>

      <div className="card-surface flex flex-col overflow-hidden lg:h-[calc(100vh-13rem)] lg:min-h-[520px] lg:flex-row lg:divide-x lg:divide-stone-200">
        {/* Left Settings Navigation (~260px on desktop, tabs on tablet, dropdown on mobile) */}
        <aside className="scroll-auto border-b border-stone-200 bg-stone-50/70 p-3.5 lg:h-full lg:w-[250px] xl:w-[260px] lg:shrink-0 lg:overflow-y-auto lg:border-b-0">
          <div className="sm:hidden">
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Settings Section
            </label>
            <select
              aria-label="Select settings section"
              value={activeSection}
              onChange={(e) => setActiveSection(e.target.value)}
              className="input-field h-10 text-sm font-semibold"
            >
              {visibleSections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.label}
                </option>
              ))}
            </select>
          </div>

          <nav className="hidden gap-1.5 overflow-x-auto sm:flex lg:flex-col">
            {visibleSections.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    isActive
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-stone-700 hover:bg-white hover:text-stone-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Settings Content */}
        <div className="scroll-auto min-w-0 flex-1 p-5 sm:p-7 lg:h-full lg:overflow-y-auto">
          {activeSection === 'general' && (
            <div className="space-y-5">
              <div className="border-b border-stone-200 pb-3.5">
                <h2 className="text-lg font-bold text-stone-900">General Settings</h2>
                <p className="mt-0.5 text-xs text-stone-500">
                  Manage application identity, logo, website URL, contact info, timezone, and language.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Application Name
                  </label>
                  <input
                    type="text"
                    value={formSettings.general.appName || ''}
                    onChange={(e) => updateField('general', 'appName', e.target.value)}
                    className="input-field h-10 text-sm"
                  />
                  {fieldErrors['general.appName'] && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {fieldErrors['general.appName']}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Application Logo URL
                  </label>
                  <input
                    type="text"
                    value={formSettings.general.logoUrl || ''}
                    onChange={(e) => updateField('general', 'logoUrl', e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className="input-field h-10 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Website URL
                  </label>
                  <input
                    type="url"
                    value={formSettings.general.websiteUrl || ''}
                    onChange={(e) => updateField('general', 'websiteUrl', e.target.value)}
                    className="input-field h-10 text-sm"
                  />
                  {fieldErrors['general.websiteUrl'] && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {fieldErrors['general.websiteUrl']}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={formSettings.general.contactEmail || ''}
                    onChange={(e) => updateField('general', 'contactEmail', e.target.value)}
                    className="input-field h-10 text-sm"
                  />
                  {fieldErrors['general.contactEmail'] && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {fieldErrors['general.contactEmail']}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={formSettings.general.contactPhone || ''}
                    onChange={(e) => updateField('general', 'contactPhone', e.target.value)}
                    className="input-field h-10 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Time Zone
                  </label>
                  <select
                    value={formSettings.general.timezone || 'Asia/Kolkata'}
                    onChange={(e) => updateField('general', 'timezone', e.target.value)}
                    className="input-field h-10 text-sm"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York</option>
                    <option value="Europe/London">Europe/London</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Language
                  </label>
                  <select
                    value={formSettings.general.language || 'en'}
                    onChange={(e) => updateField('general', 'language', e.target.value)}
                    className="input-field h-10 text-sm"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="ta">Tamil</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Business Address
                  </label>
                  <input
                    type="text"
                    value={formSettings.general.address || ''}
                    onChange={(e) => updateField('general', 'address', e.target.value)}
                    className="input-field h-10 text-sm"
                  />
                </div>
              </div>
              {renderActionFooter('general')}
            </div>
          )}

          {activeSection === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">Admin Profile</h2>
                <p className="text-xs text-stone-500">
                  Update your administrator name, contact details, profile photo URL, and password.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Email Address</label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Mobile Number</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Profile Photo URL</label>
                  <input
                    type="text"
                    value={profileForm.avatar}
                    onChange={(e) => setProfileForm((p) => ({ ...p, avatar: e.target.value }))}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Current Password</label>
                  <input
                    type="password"
                    value={profileForm.currentPassword}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, currentPassword: e.target.value }))
                    }
                    placeholder="Required only when changing password"
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">New Strong Password</label>
                  <input
                    type="password"
                    value={profileForm.newPassword}
                    onChange={(e) => setProfileForm((p) => ({ ...p, newPassword: e.target.value }))}
                    placeholder="8+ chars, upper, lower, number, symbol"
                    className="input-field text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end border-t border-stone-200 pt-4">
                <button type="submit" disabled={saving} className="btn-primary text-xs">
                  <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          )}

          {activeSection === 'rolesMatrix' && (
            <div className="space-y-5">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">Roles & Permissions Matrix</h2>
                <p className="text-xs text-stone-500">
                  Toggle View, Create, Edit, Delete, and Approve permissions for each admin role.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 bg-stone-50 uppercase text-stone-500">
                    <tr>
                      <th className="px-3 py-2.5">Role</th>
                      {PERM_KEYS.map((k) => (
                        <th key={k} className="px-3 py-2.5 text-center">
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {Object.entries(ROLE_LABELS).map(([roleKey, roleLabel]) => {
                      const perms = formSettings.rolesMatrix?.[roleKey] || {};
                      return (
                        <tr key={roleKey}>
                          <td className="px-3 py-3 font-bold text-stone-900">{roleLabel}</td>
                          {PERM_KEYS.map((perm) => (
                            <td key={perm} className="px-3 py-3 text-center">
                              <div className="inline-flex justify-center">
                                <ToggleSwitch
                                  label={`${roleLabel} ${perm}`}
                                  checked={Boolean(perms[perm])}
                                  disabled={roleKey === 'super_admin'}
                                  onChange={(val) =>
                                    updateField('rolesMatrix', roleKey, { ...perms, [perm]: val })
                                  }
                                />
                              </div>
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {renderActionFooter(
                'rolesMatrix',
                'Save changes to the Roles & Permissions matrix?'
              )}
            </div>
          )}

          {activeSection === 'userProvider' && (
            <div className="space-y-4">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">User & Provider Settings</h2>
                <p className="text-xs text-stone-500">
                  Control registration, verification, document requirements, and account suspension.
                </p>
              </div>
              <div className="divide-y divide-stone-100">
                <ToggleRow
                  title="Allow Customer Registration"
                  description="Enable new customers to create accounts."
                  checked={formSettings.userProvider.allowCustomerRegistration}
                  onChange={(v) => updateField('userProvider', 'allowCustomerRegistration', v)}
                />
                <ToggleRow
                  title="Allow Provider Registration"
                  description="Enable service providers to sign up on the platform."
                  checked={formSettings.userProvider.allowProviderRegistration}
                  onChange={(v) => updateField('userProvider', 'allowProviderRegistration', v)}
                />
                <ToggleRow
                  title="Require Provider Verification"
                  description="Providers must be approved by an admin before appearing publicly."
                  checked={formSettings.userProvider.requireProviderVerification}
                  onChange={(v) => updateField('userProvider', 'requireProviderVerification', v)}
                />
                <ToggleRow
                  title="Require Identity / License Documents"
                  description="Require providers to upload verification documents."
                  checked={formSettings.userProvider.requireDocuments}
                  onChange={(v) => updateField('userProvider', 'requireDocuments', v)}
                />
                <ToggleRow
                  title="Auto-Approve Providers"
                  description="Automatically approve new providers without manual review."
                  checked={formSettings.userProvider.autoApproveProviders}
                  onChange={(v) => updateField('userProvider', 'autoApproveProviders', v)}
                />
                <ToggleRow
                  title="Allow Account Suspension"
                  description="Permit admins to suspend or deactivate non-compliant accounts."
                  checked={formSettings.userProvider.allowAccountSuspension}
                  onChange={(v) => updateField('userProvider', 'allowAccountSuspension', v)}
                />
              </div>
              {renderActionFooter('userProvider')}
            </div>
          )}

          {activeSection === 'booking' && (
            <div className="space-y-4">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">Booking Settings</h2>
                <p className="text-xs text-stone-500">
                  Manage booking confirmation, assignment, cancellation, rescheduling, and expiration.
                </p>
              </div>
              <div className="divide-y divide-stone-100">
                <ToggleRow
                  title="Auto-Confirm Bookings"
                  description="Confirm bookings immediately upon creation."
                  checked={formSettings.booking.autoConfirmBookings}
                  onChange={(v) => updateField('booking', 'autoConfirmBookings', v)}
                />
                <ToggleRow
                  title="Auto-Assign Nearby Provider"
                  description="Automatically assign the closest available verified provider."
                  checked={formSettings.booking.autoAssignProvider}
                  onChange={(v) => updateField('booking', 'autoAssignProvider', v)}
                />
                <ToggleRow
                  title="Allow Customer Cancellation"
                  description="Customers can cancel bookings within the allowed cancellation window."
                  checked={formSettings.booking.allowCancellation}
                  onChange={(v) => updateField('booking', 'allowCancellation', v)}
                />
                <ToggleRow
                  title="Allow Booking Rescheduling"
                  description="Customers and providers can reschedule confirmed time slots."
                  checked={formSettings.booking.allowRescheduling}
                  onChange={(v) => updateField('booking', 'allowRescheduling', v)}
                />
              </div>
              <div className="grid gap-4 pt-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Cancellation Window (Hours)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="168"
                    value={formSettings.booking.cancellationWindowHours ?? 4}
                    onChange={(e) =>
                      updateField('booking', 'cancellationWindowHours', Number(e.target.value))
                    }
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Pending Booking Expiration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="1440"
                    value={formSettings.booking.bookingExpirationMinutes ?? 60}
                    onChange={(e) =>
                      updateField('booking', 'bookingExpirationMinutes', Number(e.target.value))
                    }
                    className="input-field text-sm"
                  />
                </div>
              </div>
              {renderActionFooter('booking')}
            </div>
          )}

          {activeSection === 'payment' && (
            <div className="space-y-4">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">Payment Settings</h2>
                <p className="text-xs text-stone-500">
                  Configure currency, commission, fees, taxes, refunds, and encrypted gateway keys.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Currency</label>
                  <select
                    value={formSettings.payment.currency || 'INR'}
                    onChange={(e) => updateField('payment', 'currency', e.target.value)}
                    className="input-field text-sm"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Platform Commission (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={formSettings.payment.platformCommissionPercent ?? 10}
                    onChange={(e) =>
                      updateField('payment', 'platformCommissionPercent', Number(e.target.value))
                    }
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Service Fee</label>
                  <input
                    type="number"
                    min="0"
                    value={formSettings.payment.serviceFeeAmount ?? 29}
                    onChange={(e) =>
                      updateField('payment', 'serviceFeeAmount', Number(e.target.value))
                    }
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Tax (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={formSettings.payment.taxPercent ?? 18}
                    onChange={(e) => updateField('payment', 'taxPercent', Number(e.target.value))}
                    className="input-field text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Payment Gateway Secret Key (Encrypted at Rest)
                  </label>
                  <input
                    type="password"
                    value={gatewayKeyInput}
                    onChange={(e) => setGatewayKeyInput(e.target.value)}
                    placeholder={
                      formSettings.payment.hasGatewayKey
                        ? `Saved (${formSettings.payment.gatewayKeyMasked}) — enter new key to rotate`
                        : 'Enter gateway secret key'
                    }
                    className="input-field text-sm"
                  />
                </div>
              </div>
              <div className="divide-y divide-stone-100">
                <ToggleRow
                  title="Allow Refunds"
                  description="Enable refund processing for eligible cancelled bookings."
                  checked={formSettings.payment.allowRefunds}
                  onChange={(v) => updateField('payment', 'allowRefunds', v)}
                />
                <ToggleRow
                  title="Razorpay Gateway"
                  description="Accept online card and netbanking payments via Razorpay."
                  checked={formSettings.payment.razorpayEnabled}
                  onChange={(v) => updateField('payment', 'razorpayEnabled', v)}
                />
                <ToggleRow
                  title="UPI Payments"
                  description="Allow instant UPI payments at checkout."
                  checked={formSettings.payment.upiEnabled}
                  onChange={(v) => updateField('payment', 'upiEnabled', v)}
                />
                <ToggleRow
                  title="Cash on Service (COD)"
                  description="Allow customers to pay providers directly after job completion."
                  checked={formSettings.payment.codEnabled}
                  onChange={(v) => updateField('payment', 'codEnabled', v)}
                />
              </div>
              {renderActionFooter(
                'payment',
                'Save payment gateway and fee configuration?'
              )}
            </div>
          )}

          {activeSection === 'notifications' && (
            <div className="space-y-4">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">Notification Settings</h2>
                <p className="text-xs text-stone-500">
                  Toggle delivery channels and event triggers across the platform.
                </p>
              </div>
              <div className="divide-y divide-stone-100">
                <ToggleRow
                  title="Email Notifications"
                  checked={formSettings.notifications.emailEnabled}
                  onChange={(v) => updateField('notifications', 'emailEnabled', v)}
                />
                <ToggleRow
                  title="SMS Notifications"
                  checked={formSettings.notifications.smsEnabled}
                  onChange={(v) => updateField('notifications', 'smsEnabled', v)}
                />
                <ToggleRow
                  title="In-App / Push Notifications"
                  checked={formSettings.notifications.pushEnabled}
                  onChange={(v) => updateField('notifications', 'pushEnabled', v)}
                />
                <ToggleRow
                  title="New Registrations"
                  checked={formSettings.notifications.onRegistration}
                  onChange={(v) => updateField('notifications', 'onRegistration', v)}
                />
                <ToggleRow
                  title="Booking Updates"
                  checked={formSettings.notifications.onBooking}
                  onChange={(v) => updateField('notifications', 'onBooking', v)}
                />
                <ToggleRow
                  title="Provider Verification"
                  checked={formSettings.notifications.onVerification}
                  onChange={(v) => updateField('notifications', 'onVerification', v)}
                />
                <ToggleRow
                  title="Payments & Refunds"
                  checked={formSettings.notifications.onPayment}
                  onChange={(v) => updateField('notifications', 'onPayment', v)}
                />
                <ToggleRow
                  title="Cancellations"
                  checked={formSettings.notifications.onCancellation}
                  onChange={(v) => updateField('notifications', 'onCancellation', v)}
                />
                <ToggleRow
                  title="Direct Messages"
                  checked={formSettings.notifications.onMessage}
                  onChange={(v) => updateField('notifications', 'onMessage', v)}
                />
              </div>
              {renderActionFooter('notifications')}
            </div>
          )}

          {activeSection === 'messaging' && (
            <div className="space-y-4">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">Messaging Settings</h2>
                <p className="text-xs text-stone-500">
                  Normal booking chats stay strictly private between the customer and assigned provider.
                </p>
              </div>
              <div className="divide-y divide-stone-100">
                <ToggleRow
                  title="Enable Customer–Provider Direct Chat"
                  description="Allow customers and assigned providers to message each other."
                  checked={formSettings.messaging.enableDirectChat}
                  onChange={(v) => updateField('messaging', 'enableDirectChat', v)}
                />
                <ToggleRow
                  title="Booking-Scoped Private Messaging"
                  description="Restrict normal chats to verified booking participants only."
                  checked={formSettings.messaging.bookingScopedOnly}
                  onChange={(v) => updateField('messaging', 'bookingScopedOnly', v)}
                />
                <ToggleRow
                  title="Allow File & Image Attachments"
                  description="Permit image/voice attachments inside booking chats."
                  checked={formSettings.messaging.allowAttachments}
                  onChange={(v) => updateField('messaging', 'allowAttachments', v)}
                />
                <ToggleRow
                  title="Chat Notifications"
                  description="Notify the recipient when a new booking message arrives."
                  checked={formSettings.messaging.chatNotifications}
                  onChange={(v) => updateField('messaging', 'chatNotifications', v)}
                />
                <ToggleRow
                  title="Allow Support Escalation"
                  description="Keep separate Customer Support channels available for disputes."
                  checked={formSettings.messaging.allowSupportEscalation}
                  onChange={(v) => updateField('messaging', 'allowSupportEscalation', v)}
                />
                <ToggleRow
                  title="Keep Booking Chats Private from Admin"
                  description="Admin does not automatically receive normal customer-provider booking messages."
                  checked={!formSettings.messaging.adminAutoReceiveBookingChat}
                  disabled
                  onChange={() => {}}
                />
              </div>
              {renderActionFooter('messaging')}
            </div>
          )}

          {activeSection === 'security' && (
            <div className="space-y-4">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">Security Settings</h2>
                <p className="text-xs text-stone-500">
                  Enforce password policies, 2FA, session timeouts, login limits, and audit logs.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Min Password Length
                  </label>
                  <input
                    type="number"
                    min="6"
                    max="32"
                    value={formSettings.security.minPasswordLength ?? 8}
                    onChange={(e) =>
                      updateField('security', 'minPasswordLength', Number(e.target.value))
                    }
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Session Timeout (Minutes)
                  </label>
                  <input
                    type="number"
                    min="15"
                    value={formSettings.security.sessionTimeoutMinutes ?? 120}
                    onChange={(e) =>
                      updateField('security', 'sessionTimeoutMinutes', Number(e.target.value))
                    }
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Max Failed Login Attempts
                  </label>
                  <input
                    type="number"
                    min="3"
                    max="20"
                    value={formSettings.security.maxFailedLoginAttempts ?? 5}
                    onChange={(e) =>
                      updateField('security', 'maxFailedLoginAttempts', Number(e.target.value))
                    }
                    className="input-field text-sm"
                  />
                </div>
              </div>
              <div className="divide-y divide-stone-100">
                <ToggleRow
                  title="Require Strong Passwords"
                  description="Require uppercase, lowercase, numbers, and special characters."
                  checked={formSettings.security.requireStrongPassword}
                  onChange={(v) => updateField('security', 'requireStrongPassword', v)}
                />
                <ToggleRow
                  title="Enforce Two-Factor Authentication (2FA) for Admins"
                  checked={formSettings.security.enforceTwoFactorForAdmins}
                  onChange={(v) => updateField('security', 'enforceTwoFactorForAdmins', v)}
                />
                <ToggleRow
                  title="Suspicious Login Alerts"
                  description="Alert Super Admin when logins occur from new IPs or fail repeatedly."
                  checked={formSettings.security.suspiciousLoginAlerts}
                  onChange={(v) => updateField('security', 'suspiciousLoginAlerts', v)}
                />
                <ToggleRow
                  title="Immutable Audit Logs"
                  description="Record all administrative changes in the tamper-proof audit log."
                  checked={formSettings.security.enableAuditLogs}
                  onChange={(v) => updateField('security', 'enableAuditLogs', v)}
                />
              </div>
              {renderActionFooter(
                'security',
                'Apply updated security policies across the platform?'
              )}
            </div>
          )}

          {activeSection === 'appearance' && (
            <div className="space-y-4">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">Appearance Settings</h2>
                <p className="text-xs text-stone-500">
                  Customize branding, theme colors, sidebar style, dashboard layout, and dark mode.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Logo URL</label>
                  <input
                    type="text"
                    value={formSettings.appearance.logoUrl || ''}
                    onChange={(e) => updateField('appearance', 'logoUrl', e.target.value)}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Favicon URL</label>
                  <input
                    type="text"
                    value={formSettings.appearance.faviconUrl || ''}
                    onChange={(e) => updateField('appearance', 'faviconUrl', e.target.value)}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Primary Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formSettings.appearance.primaryColor || '#0f766e'}
                      onChange={(e) => updateField('appearance', 'primaryColor', e.target.value)}
                      className="h-10 w-14 cursor-pointer rounded-lg border border-stone-200"
                    />
                    <input
                      type="text"
                      value={formSettings.appearance.primaryColor || '#0f766e'}
                      onChange={(e) => updateField('appearance', 'primaryColor', e.target.value)}
                      className="input-field text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Accent Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formSettings.appearance.accentColor || '#f59e0b'}
                      onChange={(e) => updateField('appearance', 'accentColor', e.target.value)}
                      className="h-10 w-14 cursor-pointer rounded-lg border border-stone-200"
                    />
                    <input
                      type="text"
                      value={formSettings.appearance.accentColor || '#f59e0b'}
                      onChange={(e) => updateField('appearance', 'accentColor', e.target.value)}
                      className="input-field text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Sidebar Style</label>
                  <select
                    value={formSettings.appearance.sidebarStyle || 'expanded'}
                    onChange={(e) => updateField('appearance', 'sidebarStyle', e.target.value)}
                    className="input-field text-sm"
                  >
                    <option value="expanded">Expanded</option>
                    <option value="compact">Compact</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Dashboard Layout</label>
                  <select
                    value={formSettings.appearance.dashboardLayout || 'comfortable'}
                    onChange={(e) => updateField('appearance', 'dashboardLayout', e.target.value)}
                    className="input-field text-sm"
                  >
                    <option value="comfortable">Comfortable</option>
                    <option value="compact">Compact</option>
                  </select>
                </div>
              </div>
              <ToggleRow
                title="Dark Mode Theme"
                description="Switch the default platform theme between Light and Dark mode."
                checked={formSettings.appearance.themeMode === 'dark'}
                onChange={(v) => updateField('appearance', 'themeMode', v ? 'dark' : 'light')}
              />
              {renderActionFooter('appearance')}
            </div>
          )}

          {activeSection === 'categories' && (
            <div className="space-y-5">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">Service Category Settings</h2>
                <p className="text-xs text-stone-500">
                  Create, edit, activate/deactivate, and delete service categories and icons.
                </p>
              </div>
              <form onSubmit={handleSaveCategory} className="grid gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4 sm:grid-cols-4">
                <input
                  type="text"
                  placeholder="Category Name"
                  value={catForm.name}
                  onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                  className="input-field text-sm"
                />
                <input
                  type="text"
                  placeholder="Lucide Icon (e.g. Wrench)"
                  value={catForm.icon}
                  onChange={(e) => setCatForm((p) => ({ ...p, icon: e.target.value }))}
                  className="input-field text-sm"
                />
                <input
                  type="text"
                  placeholder="Short description"
                  value={catForm.description}
                  onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
                  className="input-field text-sm"
                />
                <div className="flex gap-2">
                  <button type="submit" disabled={saving} className="btn-primary flex-1 text-xs">
                    <Plus className="h-3.5 w-3.5" /> {catForm.id ? 'Update' : 'Add'}
                  </button>
                  {catForm.id && (
                    <button
                      type="button"
                      onClick={() => setCatForm({ id: null, name: '', icon: 'Wrench', description: '' })}
                      className="btn-secondary text-xs"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="divide-y divide-stone-100 rounded-xl border border-stone-200">
                {categories.map((cat) => (
                  <div key={cat._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-stone-900">
                        {cat.name}{' '}
                        <span className="ml-1 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-stone-600">
                          {cat.icon || 'Wrench'}
                        </span>
                      </p>
                      <p className="text-xs text-stone-500">{cat.description}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <ToggleSwitch
                        label={`Toggle ${cat.name}`}
                        checked={cat.isActive !== false}
                        onChange={() => handleToggleCategory(cat)}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setCatForm({
                            id: cat._id,
                            name: cat.name,
                            icon: cat.icon || 'Wrench',
                            description: cat.description || '',
                          })
                        }
                        className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-100"
                        title="Edit category"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat._id)}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Delete category"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'system' && (
            <div className="space-y-5">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="text-lg font-bold text-stone-900">System Settings & Backups</h2>
                <p className="text-xs text-stone-500">
                  Database backup/restore, maintenance mode, storage monitoring, and audit logs.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Object.entries(storageStats).map(([key, count]) => (
                  <div key={key} className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                    <p className="text-[11px] font-bold uppercase text-stone-500">{key}</p>
                    <p className="mt-0.5 text-lg font-extrabold text-stone-900">{count}</p>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-stone-100">
                <ToggleRow
                  title="Maintenance Mode"
                  description="Temporarily disable public booking actions during system maintenance."
                  checked={formSettings.system.maintenanceMode}
                  onChange={(v) => updateField('system', 'maintenanceMode', v)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Maintenance Message
                  </label>
                  <input
                    type="text"
                    value={formSettings.system.maintenanceMessage || ''}
                    onChange={(e) => updateField('system', 'maintenanceMessage', e.target.value)}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    API Rate Limit (req / min)
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="5000"
                    value={formSettings.system.apiRateLimitPerMin ?? 200}
                    onChange={(e) =>
                      updateField('system', 'apiRateLimitPerMin', Number(e.target.value))
                    }
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
                <div className="text-xs text-stone-600">
                  <p className="font-bold text-stone-900">Database Backup & Restore</p>
                  <p>
                    Last backup:{' '}
                    {formSettings.system.lastBackupAt
                      ? formatDate(formSettings.system.lastBackupAt)
                      : 'Never'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={handleDownloadBackup} className="btn-secondary text-xs">
                    <Download className="h-3.5 w-3.5" /> Export Backup
                  </button>
                  <label className="btn-secondary cursor-pointer text-xs">
                    <Upload className="h-3.5 w-3.5" /> Restore JSON
                    <input type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />
                  </label>
                </div>
              </div>

              {recentLogs.length > 0 && (
                <div className="rounded-xl border border-stone-200">
                  <div className="border-b border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-bold text-stone-700">
                    Recent System & Configuration Logs
                  </div>
                  <div className="max-h-56 divide-y divide-stone-100 overflow-y-auto">
                    {recentLogs.map((log) => (
                      <div key={log._id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                        <div>
                          <span className="font-mono font-bold text-teal-800">{log.action}</span>{' '}
                          <span className="text-stone-600">— {log.details}</span>
                        </div>
                        <span className="shrink-0 text-stone-400">{formatDate(log.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {renderActionFooter(
                'system',
                'Save system configuration and maintenance settings?'
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sensitive Change Confirmation Modal */}
      {confirmSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card-surface w-full max-w-md p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">Confirm Configuration Change</h3>
                <p className="mt-1 text-sm text-stone-600">{confirmSaveModal.message}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSaveModal(null)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveSection(confirmSaveModal.section)}
                className="btn-primary text-xs"
              >
                {saving ? 'Saving...' : 'Confirm & Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSettings;
