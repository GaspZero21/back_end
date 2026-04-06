'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const EmailVerificationToken = sequelize.define(
  'EmailVerificationToken',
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
    tokenHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    usedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
  },
  {
    tableName: 'email_verification_tokens',
    timestamps: true,
    updatedAt: false,
  }
);

module.exports = EmailVerificationToken;
