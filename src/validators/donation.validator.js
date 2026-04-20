'use strict';

const { body, query, validationResult } = require('express-validator');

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

const CATEGORIES = ['fruits_vegetables', 'dry_goods', 'cooked_meal', 'dairy', 'bakery', 'other'];
const PICKUP_TYPES = ['home', 'public_place'];

const createRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ min: 3, max: 255 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('category').notEmpty().withMessage('Category is required').isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('quantity').optional().trim(),
  body('totalQuantity').notEmpty().withMessage('totalQuantity is required').isFloat({ min: 0.01 }).withMessage('totalQuantity must be a positive number').toFloat(),
  body('quantityUnit').trim().notEmpty().withMessage('quantityUnit is required').isLength({ max: 50 }),
  body('isUrgent').optional().isBoolean().withMessage('isUrgent must be a boolean'),
  body('expiresAt').optional().isISO8601().withMessage('expiresAt must be a valid date').toDate(),
  body('pickupAddress').trim().notEmpty().withMessage('Pickup address is required'),
  body('pickupType').notEmpty().withMessage('Pickup type is required').isIn(PICKUP_TYPES).withMessage(`pickupType must be one of: ${PICKUP_TYPES.join(', ')}`),
  body('latitude').optional().isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90'),
  body('longitude').optional().isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180'),
];

const updateRules = [
  body('title').optional().trim().isLength({ min: 3, max: 255 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('category').optional().isIn(CATEGORIES),
  body('quantity').optional().trim(),
  body('totalQuantity').optional().isFloat({ min: 0.01 }).toFloat(),
  body('quantityUnit').optional().trim().isLength({ max: 50 }),
  body('isUrgent').optional().isBoolean(),
  body('expiresAt').optional().isISO8601().toDate(),
  body('pickupAddress').optional().trim().notEmpty(),
  body('pickupType').optional().isIn(PICKUP_TYPES),
  body('latitude').optional().isFloat({ min: -90, max: 90 }),
  body('longitude').optional().isFloat({ min: -180, max: 180 }),
];

const listRules = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('category').optional().isIn(CATEGORIES),
  query('isUrgent').optional().isBoolean().toBoolean(),
  query('lat').optional().isFloat({ min: -90, max: 90 }).withMessage('lat must be a valid latitude'),
  query('lng').optional().isFloat({ min: -180, max: 180 }).withMessage('lng must be a valid longitude'),
  query('radius').optional().isFloat({ min: 0.1, max: 50 }).withMessage('radius must be between 0.1 and 50 km'),
];

module.exports = {
  validateCreateDonation: [...createRules, handleValidationErrors],
  validateUpdateDonation: [...updateRules, handleValidationErrors],
  validateListDonations: [...listRules, handleValidationErrors],
};