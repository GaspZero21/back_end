'use strict';

const { Router } = require('express');
const chatController = require('../controllers/chat.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/rbac.middleware');
const { validateSendMessage, validateReportMessage } = require('../validators/chat.validator');

const router = Router();

router.use(authenticateToken);

/**
 * @swagger
 * tags:
 *   - name: Chat
 *     description: |
 *       Secure REST messaging between donor and beneficiary.
 *       Chat is only available after the reservation is **confirmed**.
 *
 *       ---
 *
 *       ### Real-time (Socket.io)
 *
 *       Connect with your JWT access token:
 *       ```js
 *       const socket = io(API_URL, { auth: { token: accessToken } })
 *       ```
 *
 *       | Event (client → server) | Payload | Description |
 *       |---|---|---|
 *       | `join_conversation` | `{ reservationId }` | Join the room for a reservation |
 *       | `leave_conversation` | `{ reservationId }` | Leave the room |
 *
 *       | Event (server → client) | Payload | Description |
 *       |---|---|---|
 *       | `joined` | `{ room, conversationId }` | Confirms room join |
 *       | `new_message` | `Message` object | Emitted to all room participants when a message is sent |
 *       | `error` | `{ message }` | Auth or permission error |
 *
 *       > Messages are sent via REST (`POST /messages`). Socket.io only delivers them in real-time.
 *   - name: Chat Admin
 *     description: Admin moderation endpoints for flagged messages
 */

/**
 * @swagger
 * /api/v1/chat/{reservationId}:
 *   get:
 *     summary: Get conversation and paginated messages
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reservationId
 *         required: true
 *         schema: { type: string, format: uuid }
 *         description: The reservation ID (not conversation ID)
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 30 }
 *     responses:
 *       200:
 *         description: Conversation info + paginated messages (oldest first)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ChatMessagesResponse'
 *       403:
 *         description: Not a participant of this conversation
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       404:
 *         description: Conversation not found
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 */
router.get('/:reservationId', chatController.getMessages);

/**
 * @swagger
 * /api/v1/chat/{reservationId}/messages:
 *   post:
 *     summary: Send a message
 *     tags: [Chat]
 *     description: |
 *       Saves the message to the database and:
 *       - Emits a `new_message` Socket.io event to the reservation room
 *       - Creates a `NEW_MESSAGE` in-app notification for the other party
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reservationId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SendMessageRequest'
 *     responses:
 *       201:
 *         description: Message sent
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string, example: Message sent }
 *                 data:
 *                   type: object
 *                   properties:
 *                     message: { $ref: '#/components/schemas/Message' }
 *       403:
 *         description: Chat is inactive or not a participant
 *       404:
 *         description: Conversation not found
 *       422:
 *         description: Validation failed
 */
router.post('/:reservationId/messages', validateSendMessage, chatController.sendMessage);

/**
 * @swagger
 * /api/v1/chat/{reservationId}/messages/{messageId}/report:
 *   post:
 *     summary: Report a message as inappropriate
 *     tags: [Chat]
 *     description: |
 *       A message is **automatically flagged** (`isFlagged = true`) after receiving **3 reports**.
 *       Flagged messages appear in the admin moderation queue.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reservationId
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ReportMessageRequest'
 *     responses:
 *       200:
 *         description: Message reported successfully
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/SuccessResponse' }
 *       400:
 *         description: Cannot report your own message
 *       404:
 *         description: Message not found
 *       409:
 *         description: You have already reported this message
 */
router.post('/:reservationId/messages/:messageId/report', validateReportMessage, chatController.reportMessage);

/**
 * @swagger
 * /api/v1/chat/admin/flagged:
 *   get:
 *     summary: List all flagged messages pending moderation (ADMIN only)
 *     tags: [Chat Admin]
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
 *         description: Flagged messages with their reports
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     messages:
 *                       type: array
 *                       items: { $ref: '#/components/schemas/Message' }
 *                     pagination: { $ref: '#/components/schemas/Pagination' }
 *       403:
 *         description: Admin access required
 */
router.get('/admin/flagged', authorizeRoles('ADMIN'), chatController.getFlaggedMessages);

/**
 * @swagger
 * /api/v1/chat/admin/messages/{messageId}/moderate:
 *   patch:
 *     summary: Hide or restore a message (ADMIN only)
 *     tags: [Chat Admin]
 *     description: |
 *       - `isVisible: false` → hides the message from participants
 *       - `isVisible: true` → restores a previously hidden message
 *       - All reports on the message are marked as **resolved** automatically
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ModerateMessageRequest'
 *     responses:
 *       200:
 *         description: Message hidden or restored — all reports resolved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 message: { type: string, example: Message hidden successfully }
 *                 data:
 *                   type: object
 *                   properties:
 *                     message: { $ref: '#/components/schemas/Message' }
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Message not found
 */
router.patch('/admin/messages/:messageId/moderate', authorizeRoles('ADMIN'), chatController.moderateMessage);

module.exports = router;
