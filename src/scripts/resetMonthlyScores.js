'use strict';

const cron = require('node-cron');
const { User } = require('../models');

function startMonthlyResetJob() {
  // Runs at midnight on the 1st of every month
  cron.schedule('0 0 1 * *', async () => {
    try {
      const [count] = await User.update({ monthlyScore: 0 }, { where: {} });
      console.log(`[CRON] Monthly scores reset — ${count} users updated`);
    } catch (err) {
      console.error('[CRON] Monthly reset failed:', err.message);
    }
  });

  console.log('[CRON] Monthly score reset job scheduled (runs on 1st of each month)');
}

module.exports = { startMonthlyResetJob };
