'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Conversation = sequelize.define(
  'Conversation',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    reservationId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true, // one conversation per reservation
    },
    donorId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    beneficiaryId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    // Only active after reservation is confirmed
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'conversations',
    timestamps: true,
  }
);

module.exports = Conversation;
