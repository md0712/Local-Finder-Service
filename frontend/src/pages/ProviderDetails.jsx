import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Heart, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProviderProfile from '../components/provider/ProviderProfile';
import ProviderServices from '../components/provider/ProviderServices';
import ProviderAvailability from '../components/provider/ProviderAvailability';
import ReviewCard from '../components/reviews/ReviewCard';
import Loader from '../components/common/Loader';
import { providerService } from '../services/providerService';
import { userService } from '../services/userService';
import { useAuth } from '../hooks/useAuth';

const ProviderDetails = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState({ provider: null, services: [], reviews: [] });
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    providerService
      .getProviderById(id)
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to save favorites');
      return;
    }
    try {
      const res = await userService.toggleFavorite(id);
      setIsFavorite(res.isFavorite);
      toast.success(res.message);
    } catch {
      toast.error('Could not update favorites');
    }
  };

  if (loading) return <Loader fullScreen text="Loading provider profile..." />;
  if (!data.provider) {
    return <div className="py-16 text-center text-slate-500">Provider not found.</div>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap justify-end gap-3">
        <button onClick={handleToggleFavorite} className="btn-secondary text-xs">
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
          {isFavorite ? 'Saved' : 'Save Provider'}
        </button>
        {isAuthenticated && data.provider.user?._id && (
          <Link to={`/chat?peer=${data.provider.user._id}`} className="btn-primary text-xs">
            <MessageSquare className="h-4 w-4" /> Message Provider
          </Link>
        )}
      </div>

      <ProviderProfile provider={data.provider} />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <h2 className="mb-4 text-lg font-bold text-slate-900">Offered Services</h2>
            <ProviderServices services={data.services} />
          </div>

          <div>
            <h2 className="mb-4 text-lg font-bold text-slate-900">
              Customer Reviews ({data.reviews.length})
            </h2>
            {data.reviews.length === 0 ? (
              <div className="card-surface p-6 text-center text-sm text-slate-500">
                No reviews yet.
              </div>
            ) : (
              <div className="space-y-4">
                {data.reviews.map((r) => (
                  <ReviewCard key={r._id} review={r} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <ProviderAvailability
            workingHours={data.provider.workingHours}
            isAvailable={data.provider.isAvailable}
          />
        </div>
      </div>
    </div>
  );
};

export default ProviderDetails;
