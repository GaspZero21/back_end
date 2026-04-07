'use strict';

const { Router } = require('express');
const donationController = require('../controllers/donation.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/rbac.middleware');
const { uploadDonation } = require('../middlewares/upload.middleware');
const { validateCreateDonation, validateUpdateDonation } = require('../validators/donation.validator');

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Donations
 *   description: Donation management
 */

/**
 * @swagger
 * /api/v1/donations:
 *   get:
 *     summary: Get all available donations
 *     tags: [Donations]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: isUrgent
 *         schema: { type: boolean }
 *       - in: query
 *         name: pickupType
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of available donations
 */
router.get('/', donationController.getAllDonations);

/**
 * @swagger
 * /api/v1/donations/all:
 *   get:
 *     summary: Get all donations regardless of status (ADMIN only)
 *     tags: [Donations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [available, reserved, completed, expired, cancelled]
 *         description: Filter by status (omit to get all)
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: pickupType
 *         schema: { type: string }
 *       - in: query
 *         name: isUrgent
 *         schema: { type: boolean }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: All donations with pagination
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden — ADMIN role required
 */
router.get('/all', authenticateToken, authorizeRoles('ADMIN'), donationController.getAllDonationsWithStatus);

/**
 * @swagger
 * /api/v1/donations/my:
 *   get:
 *     summary: Get my donations
 *     tags: [Donations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of my donations
 *       401:
 *         description: Unauthorized
 */
router.get('/my', authenticateToken, donationController.getMyDonations);

/**
 * @swagger
 * /api/v1/donations/{id}:
 *   get:
 *     summary: Get one donation by id
 *     tags: [Donations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Donation details
 *       404:
 *         description: Donation not found
 */
router.get('/:id', donationController.getDonationById);

/**
 * @swagger
 * /api/v1/donations:
 *   post:
 *     summary: Create a new donation (DONATOR role required)
 *     tags: [Donations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/CreateDonationRequest'
 *     responses:
 *       201:
 *         description: Donation created
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden — DONATOR role required
 *       422:
 *         description: Validation failed
 */
router.post('/', authenticateToken, authorizeRoles('DONATOR', 'ADMIN'), uploadDonation, validateCreateDonation, donationController.createDonation);

/**
 * @swagger
 * /api/v1/donations/{id}:
 *   put:
 *     summary: Update a donation
 *     tags: [Donations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateDonationRequest'
 *     responses:
 *       200:
 *         description: Donation updated
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Donation not found
 *       422:
 *         description: Validation failed
 */
router.put('/:id', authenticateToken, authorizeRoles('DONATOR', 'ADMIN'), validateUpdateDonation, donationController.updateDonation);

/**
 * @swagger
 * /api/v1/donations/{id}/cancel:
 *   patch:
 *     summary: Cancel a donation
 *     tags: [Donations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Donation cancelled
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Donation not found
 */
router.patch('/:id/cancel', authenticateToken, authorizeRoles('DONATOR', 'ADMIN'), donationController.cancelDonation);

/**
 * @swagger
 * /api/v1/donations/{id}/complete:
 *   patch:
 *     summary: Mark donation as completed
 *     tags: [Donations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Donation completed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Donation not found
 */
router.patch('/:id/complete', authenticateToken, authorizeRoles('DONATOR', 'ADMIN'), donationController.completeDonation);

module.exports = router;
