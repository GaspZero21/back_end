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

const REPORT_REASONS = ['inappropriate', 'harassment', 'spam', 'personal_info', 'other'];

const sendMessageRules = [
  body('content')
    .notEmpty().withMessage('Message content is required')
    .isString()
    .isLength({ min: 1, max: 1000 }).withMessage('Message must be between 1 and 1000 characters')
    .trim(),
];

const reportMessageRules = [
  body('reason')
    .notEmpty().withMessage('Reason is required')
    .isIn(REPORT_REASONS).withMessage(`Reason must be one of: ${REPORT_REASONS.join(', ')}`),
  body('details')
    .optional()
    .isString()
    .isLength({ max: 500 }).withMessage('Details must not exceed 500 characters')
    .trim(),
];

module.exports = {
  validateSendMessage: [...sendMessageRules, handleValidationErrors],
  validateReportMessage: [...reportMessageRules, handleValidationErrors],
};
