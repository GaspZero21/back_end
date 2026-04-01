'use strict';

const { Notification } = require('../models');
const { Op } = require('sequelize');

const list = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const { count, rows } = await Notification.findAndCountAll({
      where: { userId: req.user.sub },
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    const unreadCount = await Notification.count({
      where: { userId: req.user.sub, isRead: false },
    });

    return res.status(200).json({
      success: true,
      data: {
        notifications: rows,
        unreadCount,
        pagination: { total: count, page, limit, totalPages: Math.ceil(count / limit) },
      },
    });
  } catch (err) { next(err); }
};

const markRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOne({
      where: { id: req.params.id, userId: req.user.sub },
    });
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    await notification.update({ isRead: true });
    return res.status(200).json({ success: true, message: 'Notification marked as read' });
  } catch (err) { next(err); }
};

const markAllRead = async (req, res, next) => {
  try {
    await Notification.update(
      { isRead: true },
      { where: { userId: req.user.sub, isRead: false } }
    );
    return res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (err) { next(err); }
};

module.exports = { list, markRead, markAllRead };
