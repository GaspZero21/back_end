'use strict';

const { Op } = require('sequelize');
const { UserBadge, Donation, Reservation } = require('../models');
const BADGES = require('../config/badges');
const notificationService = require('./notification.service');

async function checkAndAwardBadges(userId, trigger) {
  const eligible = BADGES.filter((b) => b.trigger === trigger);
  if (!eligible.length) return;

  const existing = await UserBadge.findAll({ where: { userId }, attributes: ['badgeKey'] });
  const owned = new Set(existing.map((b) => b.badgeKey));

  for (const badge of eligible) {
    if (owned.has(badge.key)) continue;
    if (await meetsCondition(userId, badge.key)) {
      await UserBadge.create({ userId, badgeKey: badge.key, awardedAt: new Date() });
      notificationService.notify({
        userId,
        type: 'BADGE_EARNED',
        title: `Badge débloqué : ${badge.name}`,
        message: badge.description,
        metadata: { badgeKey: badge.key },
      }).catch(() => {});
    }
  }
}

async function meetsCondition(userId, badgeKey) {
  switch (badgeKey) {
    case 'first_donation':
      return (await Donation.count({ where: { donorId: userId } })) >= 1;

    case 'green_hand':
      return (await Donation.count({ where: { donorId: userId } })) >= 10;

    case 'balanced': {
      const categories = await Donation.findAll({
        where: { donorId: userId },
        attributes: [[require('sequelize').fn('DISTINCT', require('sequelize').col('category')), 'category']],
        raw: true,
      });
      return categories.length >= 5;
    }

    case 'first_pickup':
      return (await Reservation.count({ where: { beneficiaryId: userId, status: 'completed' } })) >= 1;

    case 'recycler':
      return (await Reservation.count({ where: { beneficiaryId: userId, status: 'completed' } })) >= 20;

    case 'firefighter': {
      const count = await Reservation.count({
        where: { beneficiaryId: userId, status: 'completed' },
        include: [{ model: Donation, as: 'donation', where: { isUrgent: true }, required: true }],
      });
      return count >= 10;
    }

    case 'food_saver':
      return true;

    default:
      return false;
  }
}

async function getUserBadges(userId) {
  const records = await UserBadge.findAll({ where: { userId }, order: [['awardedAt', 'DESC']] });
  return records.map((r) => {
    const def = BADGES.find((b) => b.key === r.badgeKey);
    return { key: r.badgeKey, name: def?.name ?? r.badgeKey, description: def?.description ?? '', awardedAt: r.awardedAt };
  });
}

module.exports = { checkAndAwardBadges, getUserBadges };
