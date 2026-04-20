'use strict';

const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const createRules = [
  body('donationId')
    .notEmpty().withMessage('donationId is required')
    .isUUID().withMessage('donationId must be a valid UUID'),
  body('requestedQuantity')
    .notEmpty().withMessage('requestedQuantity is required')
    .isFloat({ min: 0.01 }).withMessage('requestedQuantity must be a positive number')
    .toFloat(),
];

const cancelRules = [
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Reason must not exceed 500 characters'),
];

module.exports = {
  validateCreateReservation: [...createRules, handleValidationErrors],
  validateCancelReservation: [...cancelRules, handleValidationErrors],
};
