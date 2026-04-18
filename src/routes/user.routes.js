'use strict';

const { Router } = require('express');
const userController = require('../controllers/user.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { uploadAvatar } = require('../middlewares/upload.middleware');

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User profile and role management
 */

/**
 * @swagger
 * /api/v1/users/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile
 *       401:
 *         description: Unauthorized
 */
router.get('/me', authenticateToken, userController.getMe);

/**
 * @swagger
 * /api/v1/users/me:
 *   patch:
 *     summary: Update current user profile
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
 */
router.patch('/me', authenticateToken, userController.updateProfile);

/**
 * @swagger
 * /api/v1/users/me/avatar:
 *   patch:
 *     summary: Upload a new avatar image
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [avatar]
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Avatar updated — returns new avatar URL
 *       400:
 *         description: No file uploaded or invalid file type
 *       401:
 *         description: Unauthorized
 */
router.patch('/me/avatar', authenticateToken, uploadAvatar, userController.updateAvatar);

/**
 * @swagger
 * /api/v1/users/me/preferences:
 *   patch:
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
 */
router.patch('/me/preferences', authenticateToken, userController.updatePreferences);

/**
 * @swagger
 * /api/v1/users/me/roles:
 *   post:
 *     summary: Add DONATOR or BENEFICIARY role to self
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
router.post('/me/roles', authenticateToken, userController.addRole);

/**
 * @swagger
 * /api/v1/users/me/roles:
 *   delete:
 *     summary: Remove DONATOR or BENEFICIARY role from self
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
 *         description: Role not found on user
 *       401:
 *         description: Unauthorized
 */
router.delete('/me/roles', authenticateToken, userController.removeRole);

/**
 * @swagger
 * /api/v1/users/{id}:
 *   get:
 *     summary: Get a user's public profile
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Public profile
 *       404:
 *         description: User not found
 */
router.get('/:id', userController.getPublicProfile);

/**
 * @swagger
 * /api/v1/users/{id}/reputation:
 *   get:
 *     summary: Get a user's reputation score
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Reputation data
 *       404:
 *         description: User not found
 */
router.get('/:id/reputation', userController.getReputation);
/**
 * @swagger
 * /api/v1/users/me/fcm-token:
 *   patch:
 *     summary: Update FCM token for push notifications
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/FcmTokenRequest'
 *     responses:
 *       200:
 *         description: FCM token updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: fcmToken is required
 *       401:
 *         description: Unauthorized
 */
router.patch('/me/fcm-token', authenticateToken, userController.updateFcmToken);
/**
 * @swagger
 * /api/v1/users/me/location:
 *   patch:
 *     summary: Update user location for nearby notifications
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LocationRequest'
 *     responses:
 *       200:
 *         description: Location updated
 *       400:
 *         description: latitude and longitude required
 *       401:
 *         description: Unauthorized
 */
router.patch('/me/location', authenticateToken, userController.updateLocation);

module.exports = router;
