'use strict';

const { Router } = require('express');
const adminController = require('../controllers/admin.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/rbac.middleware');

const router = Router();
const guard = [authenticateToken, authorizeRoles('ADMIN', 'SUPER_ADMIN')];
const superGuard = [authenticateToken, authorizeRoles('SUPER_ADMIN')];

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin-only user management
 */

/**
 * @swagger
 * /api/v1/admin/users:
 *   get:
 *     summary: List all users (paginated)
 *     tags: [Admin]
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
 *         description: Paginated list of users
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin role required
 */
router.get('/users', ...guard, adminController.listUsers);

/**
 * @swagger
 * /api/v1/admin/users:
 *   post:
 *     summary: Create a new user account
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminCreateUserRequest'
 *     responses:
 *       201:
 *         description: User created
 *       409:
 *         description: Email already in use
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin role required
 */
router.post('/users', ...superGuard, adminController.createUser);

/**
 * @swagger
 * /api/v1/admin/users/{id}:
 *   get:
 *     summary: Get a specific user with full details
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: User details
 *       404:
 *         description: User not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin role required
 */
router.get('/users/:id', ...guard, adminController.getUser);

/**
 * @swagger
 * /api/v1/admin/users/{id}:
 *   delete:
 *     summary: Delete a user account
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: User deleted
 *       404:
 *         description: User not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin role required
 */
router.delete('/users/:id', ...superGuard, adminController.deleteUser);

/**
 * @swagger
 * /api/v1/admin/users/{id}/roles:
 *   post:
 *     summary: Assign any role to a user
 *     tags: [Admin]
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
 *             $ref: '#/components/schemas/AdminRoleRequest'
 *     responses:
 *       200:
 *         description: Role assigned
 *       409:
 *         description: User already has role
 *       404:
 *         description: User not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin role required
 */
router.post('/users/:id/roles', ...superGuard, adminController.assignRole);

/**
 * @swagger
 * /api/v1/admin/users/{id}/roles:
 *   delete:
 *     summary: Remove a role from a user (cannot remove USER)
 *     tags: [Admin]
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
 *             $ref: '#/components/schemas/AdminRoleRequest'
 *     responses:
 *       200:
 *         description: Role revoked
 *       403:
 *         description: Cannot remove USER role
 *       404:
 *         description: User or role not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/users/:id/roles', ...superGuard, adminController.revokeRole);

/**
 * @swagger
 * /api/v1/admin/users/{id}/promote:
 *   post:
 *     summary: Promote a user to Food Saver (requires reputationScore >= 50)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: User promoted to Food Saver
 *       409:
 *         description: User is already a Food Saver
 *       422:
 *         description: Reputation score too low
 *       404:
 *         description: User not found
 */
router.post('/users/:id/promote', ...guard, adminController.promoteToFoodSaver);

/**
 * @swagger
 * /api/v1/admin/users/{id}/status:
 *   patch:
 *     summary: Ban or deactivate a user
 *     tags: [Admin]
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
 *             $ref: '#/components/schemas/UpdateUserStatusRequest'
 *     responses:
 *       200:
 *         description: User status updated
 *       404:
 *         description: User not found
 */
router.patch('/users/:id/status', ...guard, adminController.updateUserStatus);

/**
 * @swagger
 * /api/v1/admin/donations/{id}/visibility:
 *   patch:
 *     summary: Hide or unhide a donation
 *     tags: [Admin]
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
 *             required: [isHidden]
 *             properties:
 *               isHidden:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Donation visibility updated
 *       400:
 *         description: Invalid request body
 *       404:
 *         description: Donation not found
 */
router.patch('/donations/:id/visibility', ...guard, adminController.setDonationVisibility);

module.exports = router;