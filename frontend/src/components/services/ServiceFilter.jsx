import React, { useState } from 'react';
import { SlidersHorizontal, ChevronDown, ChevronUp } from 'lucide-react';

const ServiceFilter = ({ filters, categories = [], onChange, onReset }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="card-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="flex flex-1 items-center gap-2 text-left text-sm font-bold text-stone-900 lg:pointer-events-none"
        >
          <SlidersHorizontal className="h-4 w-4 text-teal-700" />
          <span>Filters & Sort</span>
          <span className="ml-auto text-stone-400 lg:hidden">
            {mobileOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="text-xs font-semibold text-teal-700 hover:underline"
        >
          Reset
        </button>
      </div>

      <div className={`${mobileOpen ? 'mt-4 block' : 'hidden'} space-y-4 border-t border-stone-100 pt-4 lg:mt-4 lg:block`}>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-stone-600">Category</label>
          <select
            value={filters.category}
            onChange={(e) => onChange('category', e.target.value)}
            className="input-field"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-stone-600">
            Max Price (INR)
          </label>
          <input
            type="number"
            min="0"
            placeholder="e.g. 2000"
            value={filters.maxPrice}
            onChange={(e) => onChange('maxPrice', e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-stone-600">
            Minimum Rating
          </label>
          <select
            value={filters.minRating}
            onChange={(e) => onChange('minRating', e.target.value)}
            className="input-field"
          >
            <option value="">Any Rating</option>
            <option value="4.5">4.5★ & above</option>
            <option value="4">4.0★ & above</option>
            <option value="3">3.0★ & above</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-stone-600">
            Radius ({filters.radius || 25} km)
          </label>
          <input
            type="range"
            min="2"
            max="50"
            value={filters.radius || 25}
            onChange={(e) => onChange('radius', e.target.value)}
            className="w-full accent-teal-700"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-stone-600">Sort By</label>
          <select
            value={filters.sort}
            onChange={(e) => onChange('sort', e.target.value)}
            className="input-field"
          >
            <option value="rating">Highest Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="distance">Nearest First</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default ServiceFilter;
