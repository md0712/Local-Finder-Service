import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const BackButton = ({ fallback = '/', label = '', className = '' }) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className={`inline-flex items-center gap-1.5 rounded-xl p-1.5 text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 ${className}`}
      aria-label="Go back"
      title="Go back"
    >
      <ArrowLeft className="h-5 w-5" />
      {label && <span className="text-sm font-semibold">{label}</span>}
    </button>
  );
};

export default BackButton;
