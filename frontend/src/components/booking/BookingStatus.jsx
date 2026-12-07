import React from 'react';
import { STATUS_BADGE_STYLES } from '../../utils/constants';

const BookingStatus = ({ status }) => {
  const style = STATUS_BADGE_STYLES[status] || STATUS_BADGE_STYLES.Pending;
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${style}`}>
      {status}
    </span>
  );
};

export default BookingStatus;
