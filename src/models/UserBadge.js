'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const UserBadge = sequelize.define(
  'UserBadge',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    badgeKey: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    awardedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'user_badges',
    timestamps: false,
    indexes: [{ unique: true, fields: ['userId', 'badgeKey'] }],
  }
);

module.exports = UserBadge;
