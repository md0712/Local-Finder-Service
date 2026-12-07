import React from 'react';
import { Bell, Check } from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const NotificationList = ({ notifications = [], onMarkRead }) => {
  if (!notifications.length) {
    return (
      <div className="card-surface flex flex-col items-center justify-center py-12 text-center">
        <Bell className="mb-3 h-10 w-10 text-slate-300" />
        <h3 className="text-base font-semibold text-slate-700">You're all caught up</h3>
        <p className="mt-1 text-sm text-slate-400">New booking and message alerts will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notifications.map((n) => (
        <div
          key={n._id}
          className={`card-surface flex items-start justify-between gap-4 p-4 ${
            !n.isRead ? 'border-blue-200 bg-blue-50/40' : ''
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-slate-900">{n.title}</h4>
              {!n.isRead && <span className="h-2 w-2 rounded-full bg-blue-600" />}
            </div>
            <p className="mt-1 text-sm text-slate-600">{n.message}</p>
            <p className="mt-1.5 text-xs text-slate-400">{formatDate(n.createdAt, true)}</p>
          </div>
          {!n.isRead && onMarkRead && (
            <button
              onClick={() => onMarkRead(n._id)}
              className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
            >
              <Check className="h-3.5 w-3.5" /> Read
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default NotificationList;
