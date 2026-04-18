'use strict';

const bcrypt = require('bcryptjs');
const { Op, literal } = require('sequelize');
const { User, Role, UserPreference } = require('../models');
const tokenService = require('./token.service');

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;

const ROLES_INCLUDE = {
  model: Role,
  as: 'roles',
  attributes: ['name'],
  through: { attributes: [] },
};

// List all users with pagination
async function listUsers({ page = 1, limit = 20 } = {}) {
  const p = parseInt(page, 10) || 1;
  const l = parseInt(limit, 10) || 20;
  const offset = (p - 1) * l;
  const { rows: users, count: total } = await User.findAndCountAll({
    where: {
      id: {
        [Op.notIn]: literal(
          `(SELECT ur.userId FROM user_roles ur INNER JOIN roles r ON ur.roleId = r.id WHERE r.name = 'ADMIN')`
        ),
      },
    },
    include: [ROLES_INCLUDE],
    order: [['createdAt', 'DESC']],
    limit: l,
    offset,
  });

  return {
    users,
    pagination: {
      total,
      page: p,
      limit: l,
      totalPages: Math.ceil(total / l),
    },
  };
}

// Get a single user with full details
async function getUser(userId) {
  const user = await User.findByPk(userId, {
    include: [
      ROLES_INCLUDE,
      { model: UserPreference, as: 'preferences', attributes: ['preferredCategories', 'notificationRadiusKm', 'urgentOnly'] },
    ],
  });
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });
  return user;
}

// Admin creates a user account directly
async function createUser({ name, email, password, role = 'USER' }, callerRoles = []) {
  const existing = await User.unscoped().findOne({ where: { email } });
  if (existing) throw Object.assign(new Error('Email already in use'), { status: 409 });

  const validRoles = Role.NAMES;
  if (!validRoles.includes(role)) {
    throw Object.assign(new Error(`Invalid role. Must be one of: ${validRoles.join(', ')}`), { status: 400 });
  }

  if (['ADMIN', 'SUPER_ADMIN'].includes(role) && !callerRoles.includes('SUPER_ADMIN')) {
    throw Object.assign(new Error('Only a Super Admin can create Admin or Super Admin accounts'), { status: 403 });
  }

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password: hashed, isVerified: true });

  // Always assign USER role first
  const userRole = await Role.findOne({ where: { name: 'USER' } });
  await user.addRole(userRole);

  // Assign additional role if specified
  if (role !== 'USER') {
    const extraRole = await Role.findOne({ where: { name: role } });
    await user.addRole(extraRole);
  }

  return User.findByPk(user.id, { include: [ROLES_INCLUDE] });
}

// Admin deletes a user and revokes all sessions
async function deleteUser(userId) {
  const user = await User.findByPk(userId);
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  await tokenService.revokeAllUserTokens(userId);
  await user.destroy();
}

module.exports = { listUsers, getUser, createUser, deleteUser };
