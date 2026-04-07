"use strict";

const cron = require("node-cron");
const { Op } = require("sequelize");
const { Donation } = require("../models");

const startDonationExpiryJob = () => {
  cron.schedule("*/30 * * * *", async () => {
    try {
      const result = await Donation.update(
        { status: "expired" },
        {
          where: {
            status: "available",
            expiresAt: {
              [Op.lt]: new Date(),
              [Op.ne]: null,
            },
          },
        }
      );
      console.log(`[CRON] Expired ${result[0]} donations`);
    } catch (err) {
      console.error("[CRON] Error:", err.message);
    }
  });
  console.log("[CRON] Donation expiry job scheduled");
};

module.exports = { startDonationExpiryJob };
