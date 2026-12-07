const { body } = require('express-validator');

const providerRegisterValidator = [
  body('name').trim().notEmpty().withMessage('Full name is required'),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('experienceYears').optional().isNumeric().withMessage('Experience must be a number'),
  body('serviceRadiusKm').optional().isNumeric().withMessage('Service radius must be a number'),
];

const providerUpdateValidator = [
  body('experienceYears').optional().isFloat({ min: 0, max: 60 }).withMessage('Invalid experience years'),
  body('hourlyRate').optional().isFloat({ min: 0 }).withMessage('Hourly rate must be non-negative'),
  body('serviceRadiusKm').optional().isFloat({ min: 1, max: 100 }).withMessage('Service radius must be 1-100 km'),
];

module.exports = { providerRegisterValidator, providerUpdateValidator };
