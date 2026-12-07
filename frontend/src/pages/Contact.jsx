import React, { useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../components/common/Button';

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Message received! Our support team will reply shortly.');
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <div className="card-surface p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">Contact Support</h1>
        <p className="mt-1 text-sm text-slate-500">
          Have a question about a booking or provider? Send us a note.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="text"
            required
            placeholder="Your Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input-field"
          />
          <input
            type="email"
            required
            placeholder="Your Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={4}
            required
            placeholder="How can we help?"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="input-field"
          />
          <Button type="submit" className="w-full">
            Send Message
          </Button>
        </form>
      </div>
    </div>
  );
};

export default Contact;
