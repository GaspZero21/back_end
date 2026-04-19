'use strict';

const sequelize = require('../config/database');
const User = require('./User');
const Role = require('./Role');
const UserRole = require('./UserRole');
const RefreshToken = require('./RefreshToken');
const UserPreference = require('./UserPreference');
const PasswordResetToken = require('./PasswordResetToken');
const EmailVerificationToken = require('./EmailVerificationToken');
const Donation = require('./Donation');
const Reservation = require('./Reservation');
const Notification = require('./Notification');
const Conversation = require('./Conversation');
const Message = require('./Message');
const MessageReport = require('./MessageReport');
const UserBadge = require('./UserBadge');

// ─── Associations ──────────────────────────────────────────
User.hasMany(RefreshToken, { foreignKey: 'userId', as: 'refreshTokens', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.belongsToMany(Role, { through: UserRole, foreignKey: 'userId', as: 'roles' });
Role.belongsToMany(User, { through: UserRole, foreignKey: 'roleId', as: 'users' });

User.hasOne(UserPreference, { foreignKey: 'userId', as: 'preferences', onDelete: 'CASCADE' });
UserPreference.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(PasswordResetToken, { foreignKey: 'userId', as: 'passwordResetTokens', onDelete: 'CASCADE' });
PasswordResetToken.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(EmailVerificationToken, { foreignKey: 'userId', as: 'emailVerificationTokens', onDelete: 'CASCADE' });
EmailVerificationToken.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(Donation, { foreignKey: 'donorId', as: 'donations', onDelete: 'CASCADE' });
Donation.belongsTo(User, { foreignKey: 'donorId', as: 'donor' });

Donation.hasMany(Reservation, { foreignKey: 'donationId', as: 'reservations', onDelete: 'CASCADE' });
Reservation.belongsTo(Donation, { foreignKey: 'donationId', as: 'donation' });

User.hasMany(Reservation, { foreignKey: 'beneficiaryId', as: 'reservations', onDelete: 'CASCADE' });
Reservation.belongsTo(User, { foreignKey: 'beneficiaryId', as: 'beneficiary' });

User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications', onDelete: 'CASCADE' });
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Reservation.hasOne(Conversation, { foreignKey: 'reservationId', as: 'conversation', onDelete: 'CASCADE' });
Conversation.belongsTo(Reservation, { foreignKey: 'reservationId', as: 'reservation' });

User.hasMany(Conversation, { foreignKey: 'donorId', as: 'donorConversations' });
User.hasMany(Conversation, { foreignKey: 'beneficiaryId', as: 'beneficiaryConversations' });

Conversation.hasMany(Message, { foreignKey: 'conversationId', as: 'messages', onDelete: 'CASCADE' });
Message.belongsTo(Conversation, { foreignKey: 'conversationId', as: 'conversation' });

User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });

Message.hasMany(MessageReport, { foreignKey: 'messageId', as: 'reports', onDelete: 'CASCADE' });
MessageReport.belongsTo(Message, { foreignKey: 'messageId', as: 'message' });

User.hasMany(MessageReport, { foreignKey: 'reporterId', as: 'messageReports' });
MessageReport.belongsTo(User, { foreignKey: 'reporterId', as: 'reporter' });

User.hasMany(UserBadge, { foreignKey: 'userId', as: 'badges', onDelete: 'CASCADE' });
UserBadge.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// ─── Seed default roles ────────────────────────────────────
async function seedRoles() {
  for (const name of Role.NAMES) {
    await Role.findOrCreate({ where: { name } });
  }
}

module.exports = { sequelize, User, Role, UserRole, RefreshToken, UserPreference, PasswordResetToken, EmailVerificationToken, Donation, Reservation, Notification, Conversation, Message, MessageReport, UserBadge, seedRoles };