import React, { useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../common/Button';
import { TIME_SLOTS } from '../../utils/constants';
import { bookingService } from '../../services/bookingService';
import { getErrorMessage } from '../../utils/helpers';

const BookingForm = ({ service, onSuccess }) => {
  const [form, setForm] = useState({
    scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    timeSlot: TIME_SLOTS[1],
    street: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '',
    problemDescription: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        providerId: service.provider._id,
        serviceId: service._id,
        scheduledDate: form.scheduledDate,
        timeSlot: form.timeSlot,
        serviceAddress: {
          street: form.street,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
        },
        problemDescription: form.problemDescription,
      };
      const data = await bookingService.createBooking(payload);
      toast.success('Booking request submitted!');
      onSuccess?.(data.booking);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card-surface p-6 space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Schedule Service</h3>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">Date</label>
          <input
            type="date"
            min={new Date().toISOString().split('T')[0]}
            value={form.scheduledDate}
            onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">Time Slot</label>
          <select
            value={form.timeSlot}
            onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}
            className="input-field"
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">Street Address</label>
        <input
          type="text"
          placeholder="House/Flat No, Street, Landmark"
          value={form.street}
          onChange={(e) => setForm({ ...form, street: e.target.value })}
          className="input-field"
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">City</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="input-field"
            required
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">State</label>
          <input
            type="text"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">Postal Code</label>
          <input
            type="text"
            value={form.postalCode}
            onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
          Describe the Issue
        </label>
        <textarea
          rows={3}
          placeholder="Explain what needs to be repaired, installed, or serviced..."
          value={form.problemDescription}
          onChange={(e) => setForm({ ...form, problemDescription: e.target.value })}
          className="input-field"
          required
        />
      </div>

      <Button type="submit" loading={submitting} className="w-full">
        Confirm Booking Request
      </Button>
    </form>
  );
};

export default BookingForm;
