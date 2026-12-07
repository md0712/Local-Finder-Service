import React from 'react';
import { NavLink } from 'react-router-dom';

const Sidebar = ({ title, links = [] }) => {
  return (
    <aside className="w-full shrink-0 lg:w-64">
      <div className="card-surface p-4">
        {title && (
          <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            {title}
          </p>
        )}
        <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`
                }
              >
                {Icon && <Icon className="h-4 w-4" />}
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;
