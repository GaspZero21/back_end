"use strict";

const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Donation = sequelize.define(
  "Donation",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    donorId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [3, 255],
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    category: {
      type: DataTypes.ENUM(
        "fruits_vegetables",
        "dry_goods",
        "cooked_meal",
        "dairy",
        "bakery",
        "other"
      ),
      allowNull: false,
    },
    quantity: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    isUrgent: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM(
        "available",
        "reserved",
        "completed",
        "expired",
        "cancelled"
      ),
      allowNull: false,
      defaultValue: "available",
    },
    photoUrl: {
      type: DataTypes.STRING(500),
      allowNull: false, // ← your version — photo is required
    },
    pickupAddress: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    pickupType: {
      type: DataTypes.ENUM("home", "public_place"),
      allowNull: false,
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 8),
      allowNull: true,
      validate: {
        min: -90,
        max: 90,
      },
    },
    longitude: {
      type: DataTypes.DECIMAL(11, 8),
      allowNull: true,
      validate: {
        min: -180,
        max: 180,
      },
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    isHidden: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    totalQuantity: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 1.00,
    },
    quantityUnit: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'units',
    },
    remainingQuantity: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 1.00,
    },
  },
  {
    tableName: "donations",
    timestamps: true,
  }
);

module.exports = Donation;