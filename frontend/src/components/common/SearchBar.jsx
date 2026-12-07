import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const SearchBar = ({
  initialValue = '',
  onSearch,
  placeholder = 'Search electricians, plumbers, AC repair...',
  className = '',
}) => {
  const [query, setQuery] = useState(initialValue);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(query);
    } else {
      navigate(`/services?search=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`relative flex w-full items-center ${className}`}>
      <Search className="pointer-events-none absolute left-4 h-5 w-5 text-stone-400" />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        className="h-[50px] w-full rounded-2xl border border-stone-200 bg-white pl-12 pr-28 text-sm text-stone-900 shadow-sm placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-4 focus:ring-teal-600/10"
      />
      <button
        type="submit"
        className="btn-primary absolute right-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm"
      >
        Search
      </button>
    </form>
  );
};

export default SearchBar;
