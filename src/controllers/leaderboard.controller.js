'use strict';

const leaderboardService = require('../services/leaderboard.service');
const badgeService = require('../services/badge.service');

const getLeaderboard = async (req, res, next) => {
  try {
    const { type, city, limit } = req.query;
    const data = await leaderboardService.getLeaderboard({ type, city, limit });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getUserBadges = async (req, res, next) => {
  try {
    const badges = await badgeService.getUserBadges(req.params.id);
    return res.status(200).json({ success: true, data: { badges } });
  } catch (err) {
    next(err);
  }
};

module.exports = { getLeaderboard, getUserBadges };
