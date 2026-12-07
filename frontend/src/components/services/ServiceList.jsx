import React from 'react';
import { SearchX } from 'lucide-react';
import ServiceCard from './ServiceCard';
import { CardSkeleton } from '../common/Loader';

const ServiceList = ({ services = [], loading = false }) => {
  if (loading) {
    return <CardSkeleton count={3} />;
  }

  if (!services.length) {
    return (
      <div className="card-surface flex flex-col items-center justify-center py-16 text-center">
        <SearchX className="mb-3 h-12 w-12 text-stone-300" />
        <h3 className="text-lg font-bold text-stone-800">No services found</h3>
        <p className="mt-1 max-w-sm text-sm text-stone-500">
          Try widening your search radius, clearing filters, or searching for another service.
        </p>
      </div>
    );
  }

  return (
    <div className="scroll-line flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 scroll-smooth">
      {services.map((service) => (
        <div key={service._id} className="w-full shrink-0 snap-center sm:w-[400px] sm:snap-start">
          <ServiceCard service={service} />
        </div>
      ))}
    </div>
  );
};

export default ServiceList;
