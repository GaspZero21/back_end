'use strict';

const cron = require('node-cron');
const { Op } = require('sequelize');
const { Donation } = require('../models');
const { notify } = require('../services/notification.service');

const startDonationExpiryJob = () => {
  cron.schedule('*/30 * * * *', async () => {
    try {
      const toExpire = await Donation.findAll({
        where: {
          status: 'available',
          expiresAt: {
            [Op.lt]: new Date(),
            [Op.ne]: null,
          },
        },
      });

      if (toExpire.length === 0) {
        console.log('[CRON] No donations to expire');
        return;
      }

      await Donation.update(
        { status: 'expired' },
        { where: { id: { [Op.in]: toExpire.map(d => d.id) } } }
      );

      await Promise.all(
        toExpire.map(donation =>
          notify(
            donation.donorId,
            'DONATION_EXPIRED',
            'Votre don a expiré',
            `Votre don "${donation.title}" a expiré et n'est plus visible.`,
            { donationId: donation.id }
          )
        )
      );

      console.log(`[CRON] Expired ${toExpire.length} donations and notified donors`);
    } catch (err) {
      console.error('[CRON] Error:', err.message);
    }
  });
  console.log('[CRON] Donation expiry job scheduled');
};

module.exports = { startDonationExpiryJob };