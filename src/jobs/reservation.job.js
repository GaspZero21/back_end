'use strict';

const cron = require('node-cron');
const { Op } = require('sequelize');
const { Reservation, Donation } = require('../models');
const notificationService = require('../services/notification.service');
const reputationService = require('../services/reputation.service');

/**
 * Expire all PENDING reservations whose 2h confirmation window has passed.
 * Runs every minute.
 */
async function expireReservations() {
  const expired = await Reservation.findAll({
    where: {
      status: 'pending',
      expiresAt: { [Op.lt]: new Date() },
    },
    include: [{ model: Donation, as: 'donation' }],
  });

  if (expired.length === 0) return;

  for (const reservation of expired) {
    try {
      await reservation.update({ status: 'expired' });

      // Restore quantity; reopen donation if it was fully reserved
      await reservation.donation.increment('remainingQuantity', { by: parseFloat(reservation.requestedQuantity || 1) });
      await reservation.donation.reload();
      if (reservation.donation.status === 'reserved') {
        await reservation.donation.update({ status: 'available' });
      }

      await notificationService.reservationExpired({
        donorId: reservation.donation.donorId,
        beneficiaryId: reservation.beneficiaryId,
        donationTitle: reservation.donation.title,
        reservationId: reservation.id,
        donationId: reservation.donationId,
      });

      // -15 pts for beneficiary no-show
      reputationService.decreaseReputation(reservation.beneficiaryId, 15).catch(() => {});

      console.log(`[Job] Reservation ${reservation.id} expired — donation ${reservation.donationId} back to available`);
    } catch (err) {
      console.error(`[Job] Failed to expire reservation ${reservation.id}:`, err.stack || err.message || err);
    }
  }
}

/**
 * Start the cron job. Call this once at server startup.
 */
function startReservationJob() {
  // Runs every minute
  cron.schedule('* * * * *', async () => {
    try {
      await expireReservations();
    } catch (err) {
      console.error('[Job] reservation.job error:', err.stack || err.message || err);
    }
  });

  console.log('[Job] Reservation expiry job started (runs every minute)');
}

module.exports = { startReservationJob };
