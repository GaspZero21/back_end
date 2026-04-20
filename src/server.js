"use strict";

require("dotenv").config();

const http = require("http");
const app = require("./app");
const { sequelize, seedRoles } = require("./models");
const { startReservationJob } = require("./jobs/reservation.job");
const { init: initSocket } = require("./socket");
const { startDonationExpiryJob } = require('./scripts/expireDonations');
const { startMonthlyResetJob } = require('./scripts/resetMonthlyScores');

const PORT = parseInt(process.env.PORT, 10) || 5000;

async function connectWithRetry(retries = 10, delayMs = 3000) {
  for (let i = 1; i <= retries; i++) {
    try {
      await sequelize.authenticate();
      return;
    } catch (err) {
      console.warn(`[DB] Connection attempt ${i}/${retries} failed: ${err.message}`);
      if (i === retries) throw err;
      await new Promise((res) => setTimeout(res, delayMs));
    }
  }
}

const start = async () => {
  try {
    await connectWithRetry();
    console.log("[DB] MySQL connection established");

    // alter: true only in local development — never in production
    const isDev = process.env.NODE_ENV === "development";
    await sequelize.sync({ alter: isDev });
    console.log("[DB] Models synced");

    await seedRoles();
    console.log("[DB] Roles seeded");

    startReservationJob();
    startDonationExpiryJob();
    startMonthlyResetJob();

    // Keepalive ping every 4 min to prevent Railway MySQL from sleeping
    setInterval(async () => {
      try { await sequelize.authenticate(); } catch { /* will reconnect on next query */ }
    }, 4 * 60 * 1000);

    // ─── Create HTTP server and attach Socket.io ───────────
    const httpServer = http.createServer(app);
    initSocket(httpServer);

    httpServer.listen(PORT, () => {
      console.log(`[Server] GaspZero API running on http://localhost:${PORT}`);
      console.log(`[Server] Environment: ${process.env.NODE_ENV}`);
    });
  } catch (err) {
    console.error("[Server] Failed to start:", err.message);
    process.exit(1);
  }
};

start();
