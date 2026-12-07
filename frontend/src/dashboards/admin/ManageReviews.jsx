import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import RatingStars from '../../components/reviews/RatingStars';
import Loader from '../../components/common/Loader';

const ManageReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = async () => {
    try {
      const res = await api.get('/admin/reviews');
      setReviews(res.data.reviews || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const toggleVisibility = async (review) => {
    await api.put(`/admin/reviews/${review._id}/moderate`, { isVisible: !review.isVisible });
    toast.success(`Review ${!review.isVisible ? 'published' : 'hidden'}`);
    loadReviews();
  };

  if (loading) return <Loader text="Loading reviews..." />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-slate-900">Review Moderation</h1>
      <div className="space-y-3">
        {reviews.map((r) => (
          <div key={r._id} className="card-surface flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="flex items-center gap-3">
                <p className="text-sm font-bold text-slate-900">{r.customer?.name}</p>
                <RatingStars rating={r.rating} />
              </div>
              <p className="mt-1 text-sm text-slate-600">{r.comment}</p>
            </div>
            <button onClick={() => toggleVisibility(r)} className="btn-secondary px-3 py-1.5 text-xs">
              {r.isVisible ? 'Hide Review' : 'Show Review'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ManageReviews;
