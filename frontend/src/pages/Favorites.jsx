import React, { useEffect, useState } from 'react';
import { Heart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import ProviderCard from '../components/services/ProviderCard';
import Loader from '../components/common/Loader';
import { userService } from '../services/userService';

const Favorites = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFavorites = () => {
    userService
      .getFavorites()
      .then((res) => setFavorites(res.favorites || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFavorites();
  }, []);

  const handleRemove = async (providerId) => {
    try {
      await userService.toggleFavorite(providerId);
      setFavorites((prev) => prev.filter((f) => f.provider?._id !== providerId));
      toast.success('Removed from favorites');
    } catch {
      toast.error('Failed to remove favorite');
    }
  };

  if (loading) return <Loader text="Loading favorites..." />;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-stone-900">Favorite Providers</h1>

      {favorites.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center py-12 text-center">
          <Heart className="mb-3 h-10 w-10 text-stone-300" />
          <h3 className="text-base font-bold text-stone-700">No saved providers</h3>
          <p className="mt-1 text-sm text-stone-400">
            Save your favorite professionals for quick re-booking.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {favorites.map(
            (fav) =>
              fav.provider && (
                <div key={fav._id} className="relative">
                  <ProviderCard provider={fav.provider} />
                  <button
                    onClick={() => handleRemove(fav.provider._id)}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove from Favorites
                  </button>
                </div>
              )
          )}
        </div>
      )}
    </div>
  );
};

export default Favorites;
