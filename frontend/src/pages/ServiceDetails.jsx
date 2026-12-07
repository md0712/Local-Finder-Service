import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import ServiceDetailsCard from '../components/services/ServiceDetails';
import ProviderProfile from '../components/provider/ProviderProfile';
import Loader from '../components/common/Loader';
import { serviceService } from '../services/serviceService';

const ServiceDetails = () => {
  const { id } = useParams();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    serviceService
      .getServiceById(id)
      .then((res) => setService(res.service))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loader fullScreen text="Loading service details..." />;
  if (!service) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-slate-500">
        Service not found.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <ServiceDetailsCard service={service} />
      {service.provider && (
        <div>
          <h2 className="mb-4 text-lg font-bold text-slate-900">About the Service Provider</h2>
          <ProviderProfile provider={service.provider} />
        </div>
      )}
    </div>
  );
};

export default ServiceDetails;
