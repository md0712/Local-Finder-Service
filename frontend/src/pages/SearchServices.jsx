import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import SearchBar from '../components/common/SearchBar';
import LocationSelector from '../components/home/LocationSelector';
import ServiceFilter from '../components/services/ServiceFilter';
import ServiceList from '../components/services/ServiceList';
import Pagination from '../components/common/Pagination';
import { serviceService } from '../services/serviceService';
import { useLocationContext } from '../hooks/useLocation';

const SearchServices = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { location } = useLocationContext();

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    maxPrice: '',
    minRating: '',
    radius: '25',
    sort: 'rating',
    page: 1,
  });

  useEffect(() => {
    serviceService
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        ...filters,
        lat: location?.lat,
        lng: location?.lng,
      };
      Object.keys(params).forEach((k) => {
        if (params[k] === '' || params[k] === undefined) delete params[k];
      });
      const res = await serviceService.getServices(params);
      setServices(res.services || []);
      setPagination({ page: res.page || 1, pages: res.pages || 1, total: res.total || 0 });
    } catch {
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, [filters, location]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleReset = () => {
    setSearchParams({});
    setFilters({
      search: '',
      category: '',
      maxPrice: '',
      minRating: '',
      radius: '25',
      sort: 'rating',
      page: 1,
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Find Local Service Professionals
        </h1>
        <div className="rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-sm">
          <div className="grid gap-3 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <SearchBar
                initialValue={filters.search}
                onSearch={(q) => handleFilterChange('search', q)}
              />
            </div>
            <div className="lg:col-span-7">
              <LocationSelector />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="min-w-0 lg:col-span-1">
          <ServiceFilter
            filters={filters}
            categories={categories}
            onChange={handleFilterChange}
            onReset={handleReset}
          />
        </div>

        <div className="min-w-0 lg:col-span-3">
          <p className="mb-4 text-xs font-medium text-stone-500">
            Showing {services.length} of {pagination.total} services near {location?.city}
          </p>

          <ServiceList services={services} loading={loading} />
          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
          />
        </div>
      </div>
    </div>
  );
};

export default SearchServices;
