import React from 'react';
import { Link } from 'react-router-dom';
import * as Icons from 'lucide-react';

const CategorySection = ({ categories = [] }) => {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Browse by Trade</p>
          <h2 className="mt-1 text-2xl font-extrabold text-stone-900 sm:text-3xl">
            Popular Categories
          </h2>
        </div>

        <Link
          to="/services"
          className="text-sm font-semibold text-teal-700 transition hover:translate-x-0.5 hover:underline"
        >
          View all →
        </Link>
      </div>

      <div className="scroll-line grid grid-flow-col grid-rows-2 auto-cols-[calc((100%-0.75rem)/2)] gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth sm:auto-cols-[225px] sm:gap-4">
        {categories.map((cat, idx) => {
          const IconComponent = Icons[cat.icon] || Icons.Wrench;
          return (
            <Link
              key={cat._id}
              to={`/services?category=${cat._id}`}
              style={{ animationDelay: `${Math.min(idx * 40, 400)}ms` }}
              className="card-surface animate-fade-in-up group relative flex snap-start flex-col items-start overflow-hidden p-3.5 transition-all duration-300 hover:-translate-y-1.5 hover:border-teal-400 hover:shadow-lg sm:p-5"
            >
              <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-teal-700 transition-transform duration-300 group-hover:scale-x-100" />
              <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:bg-teal-700 group-hover:text-white">
                <IconComponent className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-stone-900 transition-colors group-hover:text-teal-800">
                {cat.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-stone-500">{cat.description}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default CategorySection;
