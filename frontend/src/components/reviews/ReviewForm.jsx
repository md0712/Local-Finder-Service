import React, { useState } from 'react';
import toast from 'react-hot-toast';
import RatingStars from './RatingStars';
import Button from '../common/Button';
import { reviewService } from '../../services/reviewService';
import { getErrorMessage } from '../../utils/helpers';

const ReviewForm = ({ bookingId, onSuccess }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error('Please write a review comment');
      return;
    }
    setSubmitting(true);
    try {
      const data = await reviewService.createReview({ bookingId, rating, comment });
      toast.success('Thank you for your review!');
      setComment('');
      onSuccess?.(data.review);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card-surface p-5 space-y-4">
      <h4 className="text-base font-bold text-slate-900">Rate Your Experience</h4>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Your Rating
        </label>
        <RatingStars rating={rating} size="lg" interactive onChange={setRating} />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Review Comment
        </label>
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share details about punctuality, quality, and professionalism..."
          className="input-field"
          required
        />
      </div>
      <Button type="submit" loading={submitting}>
        Submit Review
      </Button>
    </form>
  );
};

export default ReviewForm;
