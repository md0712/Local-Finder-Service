const { body } = require('express-validator');

const createBookingValidator = [
  body('providerId').notEmpty().withMessage('Provider ID is required'),
  body('serviceId').notEmpty().withMessage('Service ID is required'),
  body('scheduledDate').notEmpty().withMessage('Scheduled date is required'),
  body('timeSlot').trim().notEmpty().withMessage('Time slot is required'),
  body('serviceAddress.street').trim().notEmpty().withMessage('Street address is required'),
  body('serviceAddress.city').trim().notEmpty().withMessage('City is required'),
  body('problemDescription').trim().notEmpty().withMessage('Problem description is required'),
];

const updateBookingStatusValidator = [
  body('status')
    .isIn(['Accepted', 'Rejected', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'])
    .withMessage('Invalid booking status'),
];

module.exports = { createBookingValidator, updateBookingStatusValidator };
