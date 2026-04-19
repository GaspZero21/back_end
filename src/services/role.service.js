'use strict';

const { User, Role, Donation } = require('../models');
const { Op } = require('sequelize');
const tokenService = require('./token.service');
const reputationService = require('./reputation.service');
const badgeService = require('./badge.service');

// Only these two roles are self-assignable by users
const SELF_ASSIGNABLE_ROLES = ['DONATOR', 'BENEFICIARY'];

// Minimum reputation score required for FOOD_SAVER promotion
const FOOD_SAVER_THRESHOLD = 50;

const ROLES_INCLUDE = { model: Role, as: 'roles', attributes: ['name'], through: { attributes: [] } };

// User adds DONATOR or BENEFICIARY to themselves
async function addUserRole(userId, roleName) {
  if (!SELF_ASSIGNABLE_ROLES.includes(roleName)) {
    throw Object.assign(
      new Error(`You can only assign these roles to yourself: ${SELF_ASSIGNABLE_ROLES.join(', ')}`),
      { status: 403 }
    );
  }

  const user = await User.findByPk(userId, { include: [ROLES_INCLUDE] });
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const alreadyHas = user.roles.some((r) => r.name === roleName);
  if (alreadyHas) {
    throw Object.assign(new Error(`You already have the ${roleName} role`), { status: 409 });
  }

  const role = await Role.findOne({ where: { name: roleName } });
  await user.addRole(role);

  return User.findByPk(userId, { include: [ROLES_INCLUDE] });
}

// User removes DONATOR or BENEFICIARY from themselves
async function removeUserRole(userId, roleName) {
  if (!SELF_ASSIGNABLE_ROLES.includes(roleName)) {
    throw Object.assign(
      new Error(`You can only remove these roles: ${SELF_ASSIGNABLE_ROLES.join(', ')}`),
      { status: 403 }
    );
  }

  const user = await User.findByPk(userId, { include: [ROLES_INCLUDE] });
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const hasRole = user.roles.some((r) => r.name === roleName);
  if (!hasRole) {
    throw Object.assign(new Error(`You do not have the ${roleName} role`), { status: 404 });
  }

  const role = await Role.findOne({ where: { name: roleName } });
  await user.removeRole(role);

  return User.findByPk(userId, { include: [ROLES_INCLUDE] });
}

// Admin promotes a user to FOOD_SAVER (requires reputationScore >= threshold)
async function promoteToFoodSaver(targetUserId) {
  const user = await User.findByPk(targetUserId, { include: [ROLES_INCLUDE] });
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  if (user.reputationScore < FOOD_SAVER_THRESHOLD) {
    throw Object.assign(
      new Error(`User needs at least ${FOOD_SAVER_THRESHOLD} reputation points to become a Food Saver (current: ${user.reputationScore})`),
      { status: 422 }
    );
  }

  const alreadyFoodSaver = user.roles.some((r) => r.name === 'FOOD_SAVER');
  if (alreadyFoodSaver) {
    throw Object.assign(new Error('User is already a Food Saver'), { status: 409 });
  }

  const role = await Role.findOne({ where: { name: 'FOOD_SAVER' } });
  await user.addRole(role);

  // +15 pts for being promoted to Food Saver + badge
  reputationService.increaseReputation(targetUserId, 15).catch(() => {});
  badgeService.checkAndAwardBadges(targetUserId, 'FOOD_SAVER_PROMOTED').catch(() => {});

  return User.findByPk(targetUserId, { include: [ROLES_INCLUDE] });
}

// Admin updates isActive / isBanned status — revokes sessions if account is restricted
async function updateUserStatus(targetUserId, { isActive, isBanned }) {
  const user = await User.findByPk(targetUserId);
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const updates = {};
  if (isActive !== undefined) updates.isActive = isActive;
  if (isBanned !== undefined) updates.isBanned = isBanned;

  await user.update(updates);

  // Revoke all sessions if account is restricted
  if (isBanned === true || isActive === false) {
    await tokenService.revokeAllUserTokens(targetUserId);
  }

  // Cancel all active donations when user is banned
  if (isBanned === true) {
    await Donation.update(
      { status: 'cancelled' },
      { where: { donorId: targetUserId, status: { [Op.in]: ['available', 'reserved'] } } }
    );
  }

  return User.findByPk(targetUserId);
}

// Admin assigns any valid role to a user
async function assignAnyRole(targetUserId, roleName) {
  if (!Role.NAMES.includes(roleName)) {
    throw Object.assign(
      new Error(`Invalid role. Must be one of: ${Role.NAMES.join(', ')}`),
      { status: 400 }
    );
  }

  const user = await User.findByPk(targetUserId, { include: [ROLES_INCLUDE] });
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const alreadyHas = user.roles.some((r) => r.name === roleName);
  if (alreadyHas) {
    throw Object.assign(new Error(`User already has the ${roleName} role`), { status: 409 });
  }

  const role = await Role.findOne({ where: { name: roleName } });
  await user.addRole(role);

  return User.findByPk(targetUserId, { include: [ROLES_INCLUDE] });
}

// Admin removes any role from a user (cannot remove the base USER role)
async function revokeAnyRole(targetUserId, roleName) {
  if (roleName === 'USER') {
    throw Object.assign(new Error('Cannot remove the base USER role'), { status: 403 });
  }

  if (!Role.NAMES.includes(roleName)) {
    throw Object.assign(
      new Error(`Invalid role. Must be one of: ${Role.NAMES.join(', ')}`),
      { status: 400 }
    );
  }

  const user = await User.findByPk(targetUserId, { include: [ROLES_INCLUDE] });
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const hasRole = user.roles.some((r) => r.name === roleName);
  if (!hasRole) {
    throw Object.assign(new Error(`User does not have the ${roleName} role`), { status: 404 });
  }

  const role = await Role.findOne({ where: { name: roleName } });
  await user.removeRole(role);

  return User.findByPk(targetUserId, { include: [ROLES_INCLUDE] });
}

module.exports = {
  addUserRole, removeUserRole,
  promoteToFoodSaver, updateUserStatus,
  assignAnyRole, revokeAnyRole,
  FOOD_SAVER_THRESHOLD,
};