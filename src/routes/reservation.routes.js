'use strict';

const { Router } = require('express');
const reservationController = require('../controllers/reservation.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/rbac.middleware');
const { validateCreateReservation, validateCancelReservation } = require('../validators/reservation.validator');

const router = Router();

router.use(authenticateToken);

/**
 * @swagger
 * tags:
 *   name: Reservations
 *   description: Reservation management
 */

/**
 * @swagger
 * /api/v1/reservations:
 *   post:
 *     summary: Request a reservation on an available donation (BENEFICIARY only)
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateReservationRequest'
 *     responses:
 *       201:
 *         description: Reservation requested — donor has 2 hours to confirm
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: object
 *                   properties:
 *                     reservation: { $ref: '#/components/schemas/Reservation' }
 *       400:
 *         description: Cannot reserve your own donation
 *       403:
 *         description: Forbidden — BENEFICIARY role required
 *       404:
 *         description: Donation not found
 *       409:
 *         description: Donation is no longer available or already has a pending reservation
 */
router.post('/', authorizeRoles('BENEFICIARY', 'ADMIN'), validateCreateReservation, reservationController.create);

/**
 * @swagger
 * /api/v1/reservations:
 *   get:
 *     summary: List my reservations (as donor or beneficiary)
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: My reservations
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     reservations:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Reservation' }
 *                     pagination: { $ref: '#/components/schemas/Pagination' }
 */
router.get('/', reservationController.list);

/**
 * @swagger
 * /api/v1/reservations/{id}:
 *   get:
 *     summary: Get a single reservation (only accessible by donor or beneficiary)
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Reservation details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     reservation: { $ref: '#/components/schemas/Reservation' }
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Reservation not found
 */
router.get('/:id', reservationController.getOne);

/**
 * @swagger
 * /api/v1/reservations/{id}:
 *   patch:
 *     summary: Update requestedQuantity of a pending reservation (beneficiary only)
 *     tags: [Reservations]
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
 *             type: object
 *             required: [requestedQuantity]
 *             properties:
 *               requestedQuantity:
 *                 type: number
 *                 minimum: 0.01
 *     responses:
 *       200:
 *         description: Reservation updated
 *       403:
 *         description: Forbidden — must be the beneficiary
 *       409:
 *         description: Reservation is not pending or quantity exceeds available
 *       404:
 *         description: Reservation not found
 */
router.patch('/:id', reservationController.update);

/**
 * @swagger
 * /api/v1/reservations/{id}/confirm:
 *   patch:
 *     summary: Confirm a pending reservation (DONATOR only, within 2h window)
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Reservation confirmed
 *       403:
 *         description: Forbidden — must be the donation owner
 *       409:
 *         description: Reservation is not pending
 *       410:
 *         description: Confirmation window has expired (2h passed)
 */
router.patch('/:id/confirm', authorizeRoles('DONATOR', 'ADMIN'), reservationController.confirm);

/**
 * @swagger
 * /api/v1/reservations/{id}/cancel:
 *   patch:
 *     summary: Cancel a reservation (donor or beneficiary)
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CancelReservationRequest'
 *     responses:
 *       200:
 *         description: Reservation cancelled — donation back to available
 *       403:
 *         description: Forbidden
 *       409:
 *         description: Reservation already completed, cancelled or expired
 */
router.patch('/:id/cancel', validateCancelReservation, reservationController.cancel);

/**
 * @swagger
 * /api/v1/reservations/{id}/complete:
 *   patch:
 *     summary: Mark reservation as completed after pickup (DONATOR only)
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Reservation completed — donation marked as completed
 *       403:
 *         description: Forbidden — must be the donation owner
 *       409:
 *         description: Only confirmed reservations can be completed
 */
router.patch('/:id/complete', authorizeRoles('DONATOR', 'ADMIN'), reservationController.complete);

/**
 * @swagger
 * /api/v1/reservations/admin/all:
 *   get:
 *     summary: Get all reservations with any status (ADMIN only)
 *     tags: [Reservations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, confirmed, cancelled, completed, expired]
 *         description: Filter by status (omit to get all)
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: All reservations with pagination
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden — ADMIN role required
 */
router.get('/admin/all', authenticateToken, authorizeRoles('ADMIN'), reservationController.adminList);

module.exports = router;
