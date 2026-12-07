const { body } = require('express-validator');

const updateProfileValidator = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters'),
  body('phone').optional().trim().notEmpty().withMessage('Phone cannot be empty'),
];

module.exports = { updateProfileValidator };
