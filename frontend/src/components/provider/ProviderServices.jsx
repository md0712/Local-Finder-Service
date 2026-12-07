import React from 'react';
import ServiceCard from '../services/ServiceCard';

const ProviderServices = ({ services = [] }) => {
  if (!services.length) {
    return (
      <div className="card-surface p-8 text-center text-sm text-slate-500">
        No services listed by this provider yet.
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {services.map((service) => (
        <ServiceCard key={service._id} service={service} />
      ))}
    </div>
  );
};

export default ProviderServices;
