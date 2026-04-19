'use strict';

const { Router } = require('express');
const leaderboardController = require('../controllers/leaderboard.controller');

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Leaderboard
 *   description: Monthly rankings and user badges
 */

/**
 * @swagger
 * /api/v1/leaderboard:
 *   get:
 *     summary: Get monthly leaderboard (top users by monthlyScore)
 *     tags: [Leaderboard]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [donors, beneficiaries]
 *         description: Filter by user type (omit for all)
 *       - in: query
 *         name: city
 *         schema: { type: string }
 *         description: Filter by city
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10, maximum: 50 }
 *     responses:
 *       200:
 *         description: Ranked list of users
 */
router.get('/', leaderboardController.getLeaderboard);

/**
 * @swagger
 * /api/v1/leaderboard/users/{id}/badges:
 *   get:
 *     summary: Get badges earned by a user
 *     tags: [Leaderboard]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: List of earned badges
 */
router.get('/users/:id/badges', leaderboardController.getUserBadges);

module.exports = router;
