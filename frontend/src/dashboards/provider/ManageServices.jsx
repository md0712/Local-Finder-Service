import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { serviceService } from '../../services/serviceService';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/formatCurrency';
import { getErrorMessage } from '../../utils/helpers';

const ManageServices = () => {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    price: '',
    priceType: 'fixed',
    durationMinutes: '60',
  });

  const loadData = async () => {
    try {
      const [srvRes, catRes] = await Promise.all([
        serviceService.getMyServices(),
        serviceService.getCategories(),
      ]);
      setServices(srvRes.services || []);
      setCategories(catRes.categories || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await serviceService.createService(form);
      toast.success('Service created!');
      setModalOpen(false);
      setForm({ title: '', description: '', category: '', price: '', priceType: 'fixed', durationMinutes: '60' });
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await serviceService.deleteService(id);
      toast.success('Service deleted');
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-slate-900">My Services</h1>
        <Button onClick={() => setModalOpen(true)} size="sm">
          <Plus className="h-4 w-4" /> Add Service
        </Button>
      </div>

      {services.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          You haven't added any services yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {services.map((s) => (
            <div key={s._id} className="card-surface flex flex-col justify-between p-5">
              <div>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  {s.category?.name}
                </span>
                <h3 className="mt-2 text-base font-bold text-slate-900">{s.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{s.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-lg font-extrabold text-slate-900">
                  {formatCurrency(s.price)}
                </span>
                <button
                  onClick={() => handleDelete(s._id)}
                  className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                  title="Delete Service"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add New Service">
        <form onSubmit={handleCreate} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Service Title (e.g. Split AC Servicing)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="input-field"
          />
          <select
            required
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="input-field"
          >
            <option value="">Select Category</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="grid gap-3 grid-cols-2">
            <input
              type="number"
              required
              min="0"
              placeholder="Price (INR)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              min="15"
              placeholder="Duration (mins)"
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              className="input-field"
            />
          </div>
          <textarea
            rows={3}
            required
            placeholder="Service description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field"
          />
          <Button type="submit" loading={saving} className="w-full">
            Create Service
          </Button>
        </form>
      </Modal>
    </div>
  );
};

export default ManageServices;
