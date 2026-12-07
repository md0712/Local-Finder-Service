import React from 'react';
import RatingStars from './RatingStars';
import { formatDate } from '../../utils/formatDate';
import { getInitials } from '../../utils/helpers';

const ReviewCard = ({ review }) => {
  return (
    <div className="card-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-600">
            {getInitials(review.customer?.name)}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{review.customer?.name || 'Customer'}</p>
            <p className="text-xs text-slate-400">{formatDate(review.createdAt)}</p>
          </div>
        </div>
        <RatingStars rating={review.rating} />
      </div>
      {review.service?.title && (
        <p className="mt-2 text-xs font-medium text-blue-600">Service: {review.service.title}</p>
      )}
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{review.comment}</p>
    </div>
  );
};

export default ReviewCard;
