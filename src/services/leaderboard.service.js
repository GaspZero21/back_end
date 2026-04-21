'use strict';

const { Op, literal } = require('sequelize');
const { User, Role } = require('../models');

const { sequelize } = require('../models');

const BASE_ATTRIBUTES = ['id', 'name', 'avatar', 'city', 'reputationScore', 'monthlyScore', 'isFoodSaver'];

async function getLeaderboard({ type, city, limit = 10 } = {}) {
  const l = Math.min(parseInt(limit, 10) || 10, 50);
  const where = {};

  if (city) where.city = city;

  // Filter by role type if specified
  let roleFilter = null;
  if (type === 'donors') roleFilter = 'DONATOR';
  else if (type === 'beneficiaries') roleFilter = 'BENEFICIARY';

  if (roleFilter) {
    where.id = {
      [Op.in]: literal(
        `(SELECT ur.userId FROM user_roles ur INNER JOIN roles r ON ur.roleId = r.id WHERE r.name = '${roleFilter}')`
      ),
    };
  }

  const users = await User.findAll({
    where,
    attributes: [
      ...BASE_ATTRIBUTES,
      [
        literal(`(SELECT COUNT(*) FROM donations WHERE donations.donorId = User.id AND donations.status = 'completed')`),
        'donationCount',
      ],
    ],
    order: [['monthlyScore', 'DESC']],
    limit: l,
  });

  return users.map((u, i) => ({ rank: i + 1, ...u.toJSON() }));
}

module.exports = { getLeaderboard };
