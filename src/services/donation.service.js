'use strict';

const { Op } = require('sequelize');
const { Donation, User } = require('../models');

const DONOR_ATTRIBUTES = ['id', 'name', 'email', 'reputationScore'];

/**
 * Create a new donation.
 */
async function createDonation(donorId, data) {
  const donation = await Donation.create({ ...data, donorId });
  return donation;
}

/**
 * List available donations with optional filters and pagination.
 */
async function listDonations({ page = 1, limit = 20, category, isUrgent, search } = {}) {
  const where = { status: 'available' };

  if (category) where.category = category;
  if (isUrgent !== undefined) where.isUrgent = isUrgent;
  if (search) {
    where[Op.or] = [
      { title: { [Op.like]: `%${search}%` } },
      { description: { [Op.like]: `%${search}%` } },
    ];
  }

  const offset = (page - 1) * limit;

  const { count, rows } = await Donation.findAndCountAll({
    where,
    include: [{ model: User, as: 'donor', attributes: DONOR_ATTRIBUTES }],
    order: [['isUrgent', 'DESC'], ['createdAt', 'DESC']],
    limit,
    offset,
  });

  return {
    donations: rows,
    pagination: { total: count, page, limit, totalPages: Math.ceil(count / limit) },
  };
}

/**
 * Get a single donation by id.
 */
async function getDonation(id) {
  const donation = await Donation.findByPk(id, {
    include: [{ model: User, as: 'donor', attributes: DONOR_ATTRIBUTES }],
  });
  if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
  return donation;
}

/**
 * Update a donation — only the owner can update, and only if status is 'available'.
 */
async function updateDonation(id, donorId, data) {
  const donation = await Donation.findByPk(id);
  if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
  if (donation.donorId !== donorId) throw Object.assign(new Error('Forbidden'), { status: 403 });
  if (donation.status !== 'available') {
    throw Object.assign(new Error('Cannot update a donation that is not available'), { status: 409 });
  }

  // Prevent overwriting controlled fields
  const { status, donorId: _d, completedAt: _c, ...safe } = data;
  await donation.update(safe);
  return donation;
}

/**
 * Cancel a donation — only the owner, only if not yet reserved/completed.
 */
async function cancelDonation(id, donorId) {
  const donation = await Donation.findByPk(id);
  if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
  if (donation.donorId !== donorId) throw Object.assign(new Error('Forbidden'), { status: 403 });

  if (['completed', 'cancelled'].includes(donation.status)) {
    throw Object.assign(new Error(`Donation is already ${donation.status}`), { status: 409 });
  }
  if (donation.status === 'reserved') {
    throw Object.assign(new Error('Cannot cancel a donation that is currently reserved'), { status: 409 });
  }

  await donation.update({ status: 'cancelled' });
  return donation;
}

/**
 * Get all donations created by a specific donor.
 */
async function getMyDonations(donorId, { page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const { count, rows } = await Donation.findAndCountAll({
    where: { donorId },
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });
  return {
    donations: rows,
    pagination: { total: count, page, limit, totalPages: Math.ceil(count / limit) },
  };
}

module.exports = { createDonation, listDonations, getDonation, updateDonation, cancelDonation, getMyDonations };
