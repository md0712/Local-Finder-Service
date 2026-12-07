import React from 'react';
import { Clock } from 'lucide-react';

const ProviderAvailability = ({ workingHours = [], isAvailable = true }) => {
  return (
    <div className="card-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Clock className="h-4 w-4 text-blue-600" /> Availability
        </h3>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
          }`}
        >
          {isAvailable ? 'Accepting Bookings' : 'Unavailable'}
        </span>
      </div>

      <div className="space-y-2 text-xs">
        {workingHours.map((slot) => (
          <div key={slot.day} className="flex items-center justify-between border-b border-slate-50 py-1.5 last:border-0">
            <span className="font-medium text-slate-700">{slot.day}</span>
            <span className="text-slate-500">
              {slot.isOpen ? `${slot.startTime} - ${slot.endTime}` : 'Closed'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProviderAvailability;
