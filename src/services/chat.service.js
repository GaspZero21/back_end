'use strict';

const { Conversation, Message, MessageReport, User, Reservation, Donation } = require('../models');
const notificationService = require('./notification.service');
const moderationService = require('./moderation.service');
const { emitNewMessage } = require('../socket');

const SENDER_ATTRIBUTES = ['id', 'name'];

// ─── Conversation ──────────────────────────────────────────────────────────

/**
 * Called automatically when a reservation is confirmed.
 * Creates the conversation in inactive state — activated right after.
 */
async function createConversation(reservationId, donorId, beneficiaryId) {
  return Conversation.create({ reservationId, donorId, beneficiaryId, isActive: true });
}

/**
 * Get conversation by reservationId.
 * Verifies the requesting user is the donor or beneficiary.
 */
async function getConversation(reservationId, userId) {
  const conversation = await Conversation.findOne({
    where: { reservationId },
    include: [
      {
        model: Reservation,
        as: 'reservation',
        include: [{ model: Donation, as: 'donation', attributes: ['id', 'title', 'status'] }],
      },
    ],
  });

  if (!conversation) {
    throw Object.assign(new Error('Conversation not found'), { status: 404 });
  }

  _assertParticipant(conversation, userId);

  return conversation;
}

// ─── Messages ──────────────────────────────────────────────────────────────

/**
 * Get paginated messages for a conversation.
 */
async function getMessages(reservationId, userId, { page = 1, limit = 30 } = {}) {
  const p = parseInt(page, 10) || 1;
  const l = parseInt(limit, 10) || 30;
  const conversation = await getConversation(reservationId, userId);
  const offset = (p - 1) * l;

  const { count, rows } = await Message.findAndCountAll({
    where: { conversationId: conversation.id, isVisible: true },
    include: [{ model: User, as: 'sender', attributes: SENDER_ATTRIBUTES }],
    order: [['createdAt', 'ASC']],
    limit: l,
    offset,
  });

  return {
    conversation,
    messages: rows,
    pagination: { total: count, page: p, limit: l, totalPages: Math.ceil(count / l) },
  };
}

/**
 * Send a message in a conversation.
 */
async function sendMessage(reservationId, senderId, content) {
  const conversation = await getConversation(reservationId, senderId);

  if (!conversation.isActive) {
    throw Object.assign(new Error('This chat is no longer active'), { status: 403 });
  }

  const { flagged } = moderationService.check(content);

  const message = await Message.create({
    conversationId: conversation.id,
    senderId,
    content,
    isVisible: !flagged,
    isFlagged: flagged,
  });

  // Reload with sender info
  await message.reload({
    include: [{ model: User, as: 'sender', attributes: SENDER_ATTRIBUTES }],
  });

  // Emit real-time event to all sockets in the reservation room
  emitNewMessage(reservationId, message);

  // Notify the other party (non-blocking — notification failure must not crash message delivery)
  const recipientId = senderId === conversation.donorId
    ? conversation.beneficiaryId
    : conversation.donorId;

  User.findByPk(senderId, { attributes: ['name'] }).then((sender) => {
    if (!sender) return;
    return notificationService.notify(
      recipientId,
      'NEW_MESSAGE',
      'Nouveau message',
      `${sender.name} vous a envoyé un message.`,
      { conversationId: conversation.id, reservationId, messageId: message.id }
    );
  }).catch((err) => {
    console.error('[chat] Failed to send NEW_MESSAGE notification:', err.message);
  });

  return message;
}

// ─── Reports ───────────────────────────────────────────────────────────────

/**
 * Report a message as inappropriate.
 */
async function reportMessage(reservationId, messageId, reporterId, reason, details) {
  const conversation = await getConversation(reservationId, reporterId);

  const message = await Message.findOne({
    where: { id: messageId, conversationId: conversation.id },
  });

  if (!message) {
    throw Object.assign(new Error('Message not found'), { status: 404 });
  }
  if (message.senderId === reporterId) {
    throw Object.assign(new Error('You cannot report your own message'), { status: 400 });
  }

  // Prevent duplicate reports from same user
  const existing = await MessageReport.findOne({ where: { messageId, reporterId } });
  if (existing) {
    throw Object.assign(new Error('You have already reported this message'), { status: 409 });
  }

  const report = await MessageReport.create({ messageId, reporterId, reason, details: details || null });

  // Auto-flag message after 3 reports
  const reportCount = await MessageReport.count({ where: { messageId } });
  if (reportCount >= 3) {
    await message.update({ isFlagged: true });
  }

  return report;
}

// ─── Admin ─────────────────────────────────────────────────────────────────

/**
 * Admin: list all flagged messages pending review.
 */
async function getFlaggedMessages({ page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const { count, rows } = await Message.findAndCountAll({
    where: { isFlagged: true },
    include: [
      { model: User, as: 'sender', attributes: SENDER_ATTRIBUTES },
      { model: MessageReport, as: 'reports', include: [{ model: User, as: 'reporter', attributes: SENDER_ATTRIBUTES }] },
    ],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });
  return { messages: rows, pagination: { total: count, page, limit, totalPages: Math.ceil(count / limit) } };
}

/**
 * Admin: hide or restore a message.
 */
async function moderateMessage(messageId, isVisible) {
  const message = await Message.findByPk(messageId);
  if (!message) throw Object.assign(new Error('Message not found'), { status: 404 });
  await message.update({ isVisible, isFlagged: false });

  // Mark all reports on this message as resolved
  await MessageReport.update({ resolved: true }, { where: { messageId } });

  return message;
}

// ─── Helper ────────────────────────────────────────────────────────────────

function _assertParticipant(conversation, userId) {
  if (conversation.donorId !== userId && conversation.beneficiaryId !== userId) {
    throw Object.assign(new Error('Forbidden — you are not a participant of this conversation'), { status: 403 });
  }
}

module.exports = {
  createConversation,
  getConversation,
  getMessages,
  sendMessage,
  reportMessage,
  getFlaggedMessages,
  moderateMessage,
};
