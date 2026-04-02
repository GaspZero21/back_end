'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const MessageReport = sequelize.define(
  'MessageReport',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    messageId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    reporterId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    reason: {
      type: DataTypes.ENUM('inappropriate', 'harassment', 'spam', 'personal_info', 'other'),
      allowNull: false,
    },
    details: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    resolved: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'message_reports',
    timestamps: true,
    updatedAt: false,
  }
);

module.exports = MessageReport;
