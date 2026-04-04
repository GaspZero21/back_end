'use strict';

const { Router } = require('express');
const donationController = require('../controllers/donation.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/rbac.middleware');
const {
  validateCreateDonation,
  validateUpdateDonation,
  validateListDonations,
} = require('../validators/donation.validator');

const router = Router();

// GET  /donations          — public, list available donations
router.get('/', validateListDonations, donationController.list);

// GET  /donations/mine     — my donations (donor)
router.get('/mine', authenticateToken, donationController.myDonations);

// GET  /donations/:id      — public, single donation
router.get('/:id', donationController.getOne);

// POST /donations          — create (DONATOR only)
router.post('/', authenticateToken, authorizeRoles('DONATOR', 'ADMIN'), validateCreateDonation, donationController.create);

// PATCH /donations/:id     — update (DONATOR owner)
router.patch('/:id', authenticateToken, authorizeRoles('DONATOR', 'ADMIN'), validateUpdateDonation, donationController.update);

// DELETE /donations/:id    — cancel (DONATOR owner)
router.delete('/:id', authenticateToken, authorizeRoles('DONATOR', 'ADMIN'), donationController.cancel);

module.exports = router;
