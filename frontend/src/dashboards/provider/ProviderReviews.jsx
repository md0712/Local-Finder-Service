import React, { useEffect, useState } from 'react';
import { reviewService } from '../../services/reviewService';
import ReviewCard from '../../components/reviews/ReviewCard';
import Loader from '../../components/common/Loader';

const ProviderReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reviewService
      .getMyReviews()
      .then((res) => setReviews(res.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading reviews..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Customer Reviews</h1>
      {reviews.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-400">
          No customer reviews yet.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <ReviewCard key={r._id} review={r} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ProviderReviews;
