'use strict';

const chatService = require('../services/chat.service');

const getMessages = async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await chatService.getMessages(req.params.reservationId, req.user.sub, { page, limit });
    return res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
};

const sendMessage = async (req, res, next) => {
  try {
    const message = await chatService.sendMessage(
      req.params.reservationId,
      req.user.sub,
      req.body.content
    );
    const responseMessage = message.isFlagged
      ? 'Your message was flagged and is under review'
      : 'Message sent';
    return res.status(201).json({ success: true, message: responseMessage, data: { message } });
  } catch (err) { next(err); }
};

const reportMessage = async (req, res, next) => {
  try {
    await chatService.reportMessage(
      req.params.reservationId,
      req.params.messageId,
      req.user.sub,
      req.body.reason,
      req.body.details
    );
    return res.status(200).json({ success: true, message: 'Message reported successfully' });
  } catch (err) { next(err); }
};

// ─── Admin ──────────────────────────────────────────────────

const getFlaggedMessages = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const result = await chatService.getFlaggedMessages({ page, limit });
    return res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
};

const moderateMessage = async (req, res, next) => {
  try {
    const isVisible = req.body.isVisible === true || req.body.isVisible === 'true';
    const message = await chatService.moderateMessage(req.params.messageId, isVisible);
    return res.status(200).json({
      success: true,
      message: `Message ${isVisible ? 'restored' : 'hidden'} successfully`,
      data: { message },
    });
  } catch (err) { next(err); }
};

module.exports = { getMessages, sendMessage, reportMessage, getFlaggedMessages, moderateMessage };
