'use strict';

const { Router } = require('express');
const userController = require('../controllers/user.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { validateProfileUpdate, validatePreferencesUpdate } = require('../validators/user.validator');

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User profile and preferences
 */

/**
 * @swagger
 * /api/v1/users/me:
 *   get:
 *     summary: Get full profile of the authenticated user (roles + preferences)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/UserProfile'
 *       401:
 *         description: Unauthorized
 */
router.get('/me', authenticateToken, userController.getMe);

/**
 * @swagger
 * /api/v1/users/profile:
 *   put:
 *     summary: Update name, avatar, or bio
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateProfileRequest'
 *     responses:
 *       200:
 *         description: Profile updated
 *       401:
 *         description: Unauthorized
 *       422:
 *         description: Validation failed
 */
router.put('/profile', authenticateToken, validateProfileUpdate, userController.updateProfile);

/**
 * @swagger
 * /api/v1/users/preferences:
 *   put:
 *     summary: Update notification preferences
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdatePreferencesRequest'
 *     responses:
 *       200:
 *         description: Preferences updated
 *       401:
 *         description: Unauthorized
 *       422:
 *         description: Validation failed
 */
router.put('/preferences', authenticateToken, validatePreferencesUpdate, userController.updatePreferences);

/**
 * @swagger
 * /api/v1/users/{id}/reputation:
 *   get:
 *     summary: Get a user's reputation score and rank (public)
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *     responses:
 *       200:
 *         description: Reputation info
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     userId:
 *                       type: string
 *                     reputationScore:
 *                       type: integer
 *                     rank:
 *                       type: string
 *                       example: Food Saver
 *       404:
 *         description: User not found
 */
router.get('/:id/reputation', userController.getReputation);

/**
 * @swagger
 * /api/v1/users/roles:
 *   post:
 *     summary: Add DONATOR or BENEFICIARY role to yourself
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RoleRequest'
 *     responses:
 *       200:
 *         description: Role added
 *       403:
 *         description: Role not self-assignable
 *       409:
 *         description: Role already assigned
 *       401:
 *         description: Unauthorized
 */
router.post('/roles', authenticateToken, userController.addRole);

/**
 * @swagger
 * /api/v1/users/roles:
 *   delete:
 *     summary: Remove DONATOR or BENEFICIARY role from yourself
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RoleRequest'
 *     responses:
 *       200:
 *         description: Role removed
 *       403:
 *         description: Role not removable
 *       404:
 *         description: Role not assigned
 *       401:
 *         description: Unauthorized
 */
router.delete('/roles', authenticateToken, userController.removeRole);

module.exports = router;
