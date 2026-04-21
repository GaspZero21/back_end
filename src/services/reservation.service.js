'use strict';

const { Reservation, Donation, User } = require('../models');
const notificationService = require('./notification.service');
const chatService = require('./chat.service');
const reputationService = require('./reputation.service');
const badgeService = require('./badge.service');

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

const INCLUDE_FULL = [
  { model: Donation, as: 'donation', include: [{ model: User, as: 'donor', attributes: ['id', 'name', 'email'] }] },
  { model: User, as: 'beneficiary', attributes: ['id', 'name', 'email'] },
];

/**
 * Beneficiary requests a reservation on an available donation.
 */
async function requestReservation(beneficiaryId, donationId, requestedQuantity) {
  const donation = await Donation.findByPk(donationId);
  if (!donation) throw Object.assign(new Error('Donation not found'), { status: 404 });
  if (donation.status !== 'available') {
    throw Object.assign(new Error('This donation is no longer available'), { status: 409 });
  }
  if (donation.donorId === beneficiaryId) {
    throw Object.assign(new Error('You cannot reserve your own donation'), { status: 400 });
  }

  const qty = parseFloat(requestedQuantity) || 1;
  if (qty <= 0) throw Object.assign(new Error('Requested quantity must be greater than 0'), { status: 400 });
  if (qty > parseFloat(donation.remainingQuantity)) {
    throw Object.assign(new Error('Requested quantity exceeds available amount'), { status: 409 });
  }

  // Prevent duplicate pending reservation from same beneficiary
  const existing = await Reservation.findOne({
    where: { donationId, beneficiaryId, status: 'pending' },
  });
  if (existing) throw Object.assign(new Error('You already have a pending reservation for this donation'), { status: 409 });

  const expiresAt = new Date(Date.now() + TWO_HOURS_MS);
  const reservation = await Reservation.create({ donationId, beneficiaryId, expiresAt, requestedQuantity: qty });

  // Decrement remaining quantity; lock donation if fully taken
  const newRemaining = parseFloat(donation.remainingQuantity) - qty;
  await donation.update({
    remainingQuantity: newRemaining,
    status: newRemaining <= 0 ? 'reserved' : 'available',
  });

  // Notify the donor
  const beneficiary = await User.findByPk(beneficiaryId, { attributes: ['name'] });
  await notificationService.reservationRequested({
    donorId: donation.donorId,
    beneficiaryName: beneficiary.name,
    donationTitle: donation.title,
    reservationId: reservation.id,
    donationId: donation.id,
  });

  return reservation;
}

/**
 * Donor confirms a pending reservation (must be within the 2h window).
 */
async function confirmReservation(reservationId, donorId) {
  const reservation = await Reservation.findByPk(reservationId, { include: INCLUDE_FULL });
  if (!reservation) throw Object.assign(new Error('Reservation not found'), { status: 404 });
  if (reservation.donation.donorId !== donorId) throw Object.assign(new Error('Forbidden'), { status: 403 });
  if (reservation.status !== 'pending') {
    throw Object.assign(new Error(`Reservation is already ${reservation.status}`), { status: 409 });
  }
  if (new Date() > reservation.expiresAt) {
    throw Object.assign(new Error('Confirmation window has expired'), { status: 410 });
  }

  await reservation.update({ status: 'confirmed', confirmedAt: new Date() });

  // Auto-create the dedicated chat for this reservation
  await chatService.createConversation(
    reservation.id,
    reservation.donation.donorId,
    reservation.beneficiaryId
  );

  await notificationService.reservationConfirmed({
    beneficiaryId: reservation.beneficiaryId,
    donationTitle: reservation.donation.title,
    reservationId: reservation.id,
    donationId: reservation.donationId,
  });

  return reservation;
}

/**
 * Cancel a reservation — can be done by the beneficiary OR the donor.
 */
async function cancelReservation(reservationId, userId, reason) {
  const reservation = await Reservation.findByPk(reservationId, { include: INCLUDE_FULL });
  if (!reservation) throw Object.assign(new Error('Reservation not found'), { status: 404 });

  const isDonor = reservation.donation.donorId === userId;
  const isBeneficiary = reservation.beneficiaryId === userId;
  if (!isDonor && !isBeneficiary) throw Object.assign(new Error('Forbidden'), { status: 403 });

  if (['completed', 'cancelled', 'expired'].includes(reservation.status)) {
    throw Object.assign(new Error(`Reservation is already ${reservation.status}`), { status: 409 });
  }

  await reservation.update({
    status: 'cancelled',
    cancelledAt: new Date(),
    cancellationReason: reason || null,
  });

  // Restore quantity; reopen donation if it was fully reserved
  await reservation.donation.increment('remainingQuantity', { by: parseFloat(reservation.requestedQuantity) });
  await reservation.donation.reload();
  if (reservation.donation.status === 'reserved') {
    await reservation.donation.update({ status: 'available' });
  }

  // -10 pts for the party who cancelled
  reputationService.decreaseReputation(userId, 10).catch(() => {});

  await notificationService.reservationCancelled({
    donorId: reservation.donation.donorId,
    beneficiaryId: reservation.beneficiaryId,
    donationTitle: reservation.donation.title,
    cancelledBy: isDonor ? 'donor' : 'beneficiary',
    reservationId: reservation.id,
    donationId: reservation.donationId,
  });

  return reservation;
}

/**
 * Donor marks the donation as picked up (completed).
 */
async function completeReservation(reservationId, donorId) {
  const reservation = await Reservation.findByPk(reservationId, { include: INCLUDE_FULL });
  if (!reservation) throw Object.assign(new Error('Reservation not found'), { status: 404 });
  if (reservation.donation.donorId !== donorId) throw Object.assign(new Error('Forbidden'), { status: 403 });
  if (reservation.status !== 'confirmed') {
    throw Object.assign(new Error('Only confirmed reservations can be completed'), { status: 409 });
  }

  const now = new Date();
  await reservation.update({ status: 'completed', completedAt: now });

  // Complete the donation only when fully reserved and no active reservations remain
  await reservation.donation.reload();
  if (parseFloat(reservation.donation.remainingQuantity) <= 0) {
    const { Op } = require('sequelize');
    const activeCount = await Reservation.count({
      where: { donationId: reservation.donationId, status: { [Op.in]: ['pending', 'confirmed'] } },
    });
    if (activeCount === 0) {
      await reservation.donation.update({ status: 'completed', completedAt: now });
    }
  }

  // +5 pts for beneficiary who honored the pickup
  reputationService.increaseReputation(reservation.beneficiaryId, 5).catch(() => {});
  badgeService.checkAndAwardBadges(reservation.beneficiaryId, 'RESERVATION_COMPLETED').catch(() => {});

  await notificationService.reservationCompleted({
    donorId: reservation.donation.donorId,
    beneficiaryId: reservation.beneficiaryId,
    donationTitle: reservation.donation.title,
    reservationId: reservation.id,
    donationId: reservation.donationId,
  });

  return reservation;
}

/**
 * List reservations for the authenticated user (as donor or beneficiary).
 */
async function getMyReservations(userId, { page = 1, limit = 20 } = {}) {
  const { Op } = require('sequelize');
  const p = parseInt(page, 10) || 1;
  const l = parseInt(limit, 10) || 20;
  const offset = (p - 1) * l;

  const { count, rows } = await Reservation.findAndCountAll({
    where: {
      [Op.or]: [
        { beneficiaryId: userId },
        { '$donation.donorId$': userId },
      ],
    },
    include: INCLUDE_FULL,
    order: [['createdAt', 'DESC']],
    limit: l,
    offset,
    subQuery: false,
  });

  return {
    reservations: rows,
    pagination: { total: count, page: p, limit: l, totalPages: Math.ceil(count / l) },
  };
}

/**
 * Get a single reservation by id.
 */
async function getReservation(reservationId, userId) {
  const reservation = await Reservation.findByPk(reservationId, { include: INCLUDE_FULL });
  if (!reservation) throw Object.assign(new Error('Reservation not found'), { status: 404 });

  const isDonor = reservation.donation.donorId === userId;
  const isBeneficiary = reservation.beneficiaryId === userId;
  if (!isDonor && !isBeneficiary) throw Object.assign(new Error('Forbidden'), { status: 403 });

  return reservation;
}

/**
 * Beneficiary updates requestedQuantity of a pending reservation.
 */
async function updateReservation(reservationId, beneficiaryId, requestedQuantity) {
  const reservation = await Reservation.findByPk(reservationId, { include: INCLUDE_FULL });
  if (!reservation) throw Object.assign(new Error('Reservation not found'), { status: 404 });
  if (reservation.beneficiaryId !== beneficiaryId) throw Object.assign(new Error('Forbidden'), { status: 403 });
  if (reservation.status !== 'pending') {
    throw Object.assign(new Error('Only pending reservations can be updated'), { status: 409 });
  }

  const newQty = parseFloat(requestedQuantity);
  if (!newQty || newQty <= 0) throw Object.assign(new Error('Requested quantity must be greater than 0'), { status: 400 });

  const donation = reservation.donation;
  const oldQty = parseFloat(reservation.requestedQuantity);
  const diff = newQty - oldQty;

  if (diff > parseFloat(donation.remainingQuantity)) {
    throw Object.assign(new Error('Requested quantity exceeds available amount'), { status: 409 });
  }

  await reservation.update({ requestedQuantity: newQty });
  const newRemaining = parseFloat(donation.remainingQuantity) - diff;
  await donation.update({
    remainingQuantity: newRemaining,
    status: newRemaining <= 0 ? 'reserved' : 'available',
  });

  return Reservation.findByPk(reservationId, { include: INCLUDE_FULL });
}

/**
 * Admin: list all reservations with optional status filter and pagination.
 */
async function getAllReservations({ status, page = 1, limit = 20 } = {}) {
  const VALID_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed', 'expired'];
  const where = {};
  if (status && VALID_STATUSES.includes(status)) where.status = status;

  const p = parseInt(page, 10) || 1;
  const l = parseInt(limit, 10) || 20;
  const offset = (p - 1) * l;

  const { count, rows } = await Reservation.findAndCountAll({
    where,
    include: INCLUDE_FULL,
    order: [['createdAt', 'DESC']],
    limit: l,
    offset,
  });

  return {
    reservations: rows,
    pagination: { total: count, page: p, limit: l, totalPages: Math.ceil(count / l) },
  };
}

module.exports = {
  requestReservation,
  confirmReservation,
  cancelReservation,
  completeReservation,
  updateReservation,
  getMyReservations,
  getReservation,
  getAllReservations,
};
