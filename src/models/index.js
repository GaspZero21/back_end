'use strict';

const sequelize = require('../config/database');
const User = require('./User');
const RefreshToken = require('./RefreshToken');

// ─── Associations ──────────────────────────────────────────
User.hasMany(RefreshToken, { foreignKey: 'userId', as: 'refreshTokens', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = { sequelize, User, RefreshToken };
