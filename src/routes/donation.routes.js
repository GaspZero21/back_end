'use strict';

const { Router } = require('express');
const donationController = require('../controllers/donation.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/rbac.middleware');
const { uploadDonation } = require('../middlewares/upload.middleware');
const { validateCreateDonation, validateUpdateDonation, validateListDonations } = require('../validators/donation.validator');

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
 *     summary: Get all available donations with optional filters
 *     tags: [Donations]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [fruits_vegetables, dry_goods, cooked_meal, dairy, bakery, other]
 *       - in: query
 *         name: isUrgent
 *         schema: { type: boolean }
 *       - in: query
 *         name: pickupType
 *         schema:
 *           type: string
 *           enum: [home, public_place]
 *       - in: query
 *         name: lat
 *         schema: { type: number }
 *         description: User latitude for distance filtering
 *       - in: query
 *         name: lng
 *         schema: { type: number }
 *         description: User longitude for distance filtering
 *       - in: query
 *         name: radius
 *         schema: { type: number }
 *         description: Search radius in km (0.1 to 50)
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: List of available donations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   markerColor:
 *                     type: string
 *                     enum: [green, orange, red]
 *                     description: >
 *                       Map marker color based on urgency and category.
 *                       red = urgent or cooked_meal/dairy,
 *                       orange = dry_goods,
 *                       green = fruits_vegetables/bakery/other (non-urgent)
 *       422:
 *         description: Validation failed
 */
router.get('/', validateListDonations, donationController.getAllDonations);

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
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: isHidden
 *         schema:
 *           type: boolean
 *         description: Filter by visibility (true = hidden only, false = visible only, omit = all)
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
 *     summary: Get my donations as donor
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
 *     summary: Update my donation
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
 *         description: Not your donation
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
 *     summary: Cancel my donation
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
 *       400:
 *         description: Can only cancel available donations
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not your donation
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
 *       400:
 *         description: Can only complete reserved donations
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not your donation
 *       404:
 *         description: Donation not found
 */
router.patch('/:id/complete', authenticateToken, authorizeRoles('DONATOR', 'ADMIN'), donationController.completeDonation);

/**
 * @swagger
 * /api/v1/donations/{id}/reservations:
 *   get:
 *     summary: List all reservations for a donation (donor only)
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
 *         description: List of reservations with requestedQuantity per beneficiary
 *       403:
 *         description: Not your donation
 *       404:
 *         description: Donation not found
 */
router.get('/:id/reservations', authenticateToken, donationController.getDonationReservations);

module.exports = router;