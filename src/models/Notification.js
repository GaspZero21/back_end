'use strict';

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const NOTIFICATION_TYPES = [
  'RESERVATION_REQUESTED',   // donator receives this
  'RESERVATION_CONFIRMED',   // beneficiary receives this
  'RESERVATION_CANCELLED',   // both parties
  'RESERVATION_EXPIRED',     // both parties
  'RESERVATION_COMPLETED',   // both parties
  'DONATION_EXPIRED',        // donator receives this
  'NEW_MESSAGE',             // receiver of a chat message
  'NEARBY_DONATION',
  'MATCHING_DONATION',
  'URGENT_DONATION',
  'BADGE_EARNED',
];

const Notification = sequelize.define(
  'Notification',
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
    type: {
      type: DataTypes.ENUM(...NOTIFICATION_TYPES),
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    // Extra context: reservationId, donationId, etc.
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    tableName: 'notifications',
    timestamps: true,
    updatedAt: false,
  }
);

Notification.TYPES = NOTIFICATION_TYPES;

module.exports = Notification;
