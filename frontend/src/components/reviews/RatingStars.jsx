import React from 'react';
import { Star } from 'lucide-react';

const RatingStars = ({ rating = 0, size = 'sm', interactive = false, onChange }) => {
  const starSize = size === 'lg' ? 'h-6 w-6' : size === 'md' ? 'h-5 w-5' : 'h-4 w-4';
  const rounded = Math.round(Number(rating || 0));

  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type={interactive ? 'button' : undefined}
          disabled={!interactive}
          onClick={() => interactive && onChange?.(star)}
          className={interactive ? 'cursor-pointer transition hover:scale-110' : 'cursor-default'}
        >
          <Star
            className={`${starSize} ${
              star <= (interactive ? rating : rounded)
                ? 'fill-amber-400 text-amber-400'
                : 'text-slate-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
};

export default RatingStars;
