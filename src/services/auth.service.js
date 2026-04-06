'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { User, Role, PasswordResetToken, EmailVerificationToken } = require('../models');
const tokenService = require('./token.service');
const emailService = require('./email.service');

async function _createAndSendVerificationOtp(user) {
  await EmailVerificationToken.update(
    { usedAt: new Date() },
    { where: { userId: user.id, usedAt: null } }
  );
  const otp = String(crypto.randomInt(100000, 999999));
  const tokenHash = crypto.createHash('sha256').update(otp).digest('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await EmailVerificationToken.create({ userId: user.id, tokenHash, expiresAt });
  await emailService.sendEmailVerification(user.email, user.name, otp);
}

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;

const ROLES_INCLUDE = { model: Role, as: 'roles', attributes: ['name'], through: { attributes: [] } };

function buildPayload(user) {
  const roles = (user.roles || []).map((r) => r.name);
  return { sub: user.id, email: user.email, roles, isActive: user.isActive, isBanned: user.isBanned };
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phoneNumber: user.phoneNumber ?? null,
    roles: (user.roles || []).map((r) => r.name),
    reputationScore: user.reputationScore,
    isActive: user.isActive,
    isBanned: user.isBanned,
    createdAt: user.createdAt,
  };
}

// Register — create account, send verification OTP, return no tokens until email verified
async function register({ name, email, password, phoneNumber }) {
  const existing = await User.unscoped().findOne({ where: { email } });
  if (existing) throw Object.assign(new Error('Email already in use'), { status: 409 });

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    password: hashed,
    phoneNumber: phoneNumber || null,
    isVerified: false,
  });

  const userRole = await Role.findOne({ where: { name: 'USER' } });
  await user.addRole(userRole);

  await _createAndSendVerificationOtp(user);

  return { email: user.email };
}

// Login — validate credentials, return tokens
async function login({ email, password }) {
  const user = await User.scope('withPassword').findOne({ where: { email }, include: [ROLES_INCLUDE] });
  if (!user) throw Object.assign(new Error('Invalid email or password'), { status: 401 });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw Object.assign(new Error('Invalid email or password'), { status: 401 });

  if (!user.isVerified) throw Object.assign(new Error('Please verify your email before logging in'), { status: 403 });
  if (user.isBanned) throw Object.assign(new Error('Your account has been banned'), { status: 403 });
  if (!user.isActive) throw Object.assign(new Error('Your account is inactive'), { status: 403 });

  const payload = buildPayload(user);
  const accessToken = tokenService.signAccessToken(payload);
  const refreshToken = await tokenService.createRefreshToken(user.id);

  return { user: sanitizeUser(user), accessToken, refreshToken };
}

// Refresh — rotate token (revoke old, issue new pair)
async function refresh(incomingToken) {
  const { decoded, stored } = await tokenService.verifyRefreshToken(incomingToken);
  stored.revoked = true;
  await stored.save();

  const user = await User.findByPk(decoded.sub, { include: [ROLES_INCLUDE] });
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const payload = buildPayload(user);
  const accessToken = tokenService.signAccessToken(payload);
  const refreshToken = await tokenService.createRefreshToken(user.id);

  return { accessToken, refreshToken };
}

// Logout — revoke the provided refresh token
async function logout(token) {
  await tokenService.revokeRefreshToken(token);
}

// Verify email — check OTP, mark user as verified, return tokens
async function verifyEmail(email, otp) {
  const user = await User.unscoped().findOne({ where: { email }, include: [ROLES_INCLUDE] });
  if (!user) throw Object.assign(new Error('Invalid or expired code'), { status: 400 });

  if (user.isVerified) throw Object.assign(new Error('Email is already verified'), { status: 409 });

  const tokenHash = crypto.createHash('sha256').update(otp).digest('hex');
  const record = await EmailVerificationToken.findOne({ where: { tokenHash, userId: user.id, usedAt: null } });

  if (!record || record.expiresAt < new Date()) {
    throw Object.assign(new Error('Invalid or expired code'), { status: 400 });
  }

  await user.update({ isVerified: true });
  await record.update({ usedAt: new Date() });

  const payload = buildPayload(user);
  const accessToken = tokenService.signAccessToken(payload);
  const refreshToken = await tokenService.createRefreshToken(user.id);

  return { user: sanitizeUser(user), accessToken, refreshToken };
}

// Resend verification OTP
async function resendVerification(email) {
  const user = await User.unscoped().findOne({ where: { email } });
  if (!user) return; // Silently return — prevents email enumeration

  if (user.isVerified) throw Object.assign(new Error('Email is already verified'), { status: 409 });

  await _createAndSendVerificationOtp(user);
}

// Forgot password — generate 6-digit OTP and send via email
async function forgotPassword(email) {
  const user = await User.unscoped().findOne({ where: { email } });

  // Silently return if email not found — prevents email enumeration
  if (!user) return;

  // Invalidate any existing unused tokens for this user
  await PasswordResetToken.update(
    { usedAt: new Date() },
    { where: { userId: user.id, usedAt: null } }
  );

  const otp = String(crypto.randomInt(100000, 999999));
  const tokenHash = crypto.createHash('sha256').update(otp).digest('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  await PasswordResetToken.create({ userId: user.id, tokenHash, expiresAt });

  await emailService.sendPasswordReset(user.email, user.name, otp);
}

// Verify OTP — check if the code is valid without consuming it
async function verifyOtp(email, otp) {
  const user = await User.unscoped().findOne({ where: { email } });
  if (!user) throw Object.assign(new Error('Invalid or expired code'), { status: 400 });

  const tokenHash = crypto.createHash('sha256').update(otp).digest('hex');
  const record = await PasswordResetToken.findOne({ where: { tokenHash, userId: user.id, usedAt: null } });

  if (!record || record.expiresAt < new Date()) {
    throw Object.assign(new Error('Invalid or expired code'), { status: 400 });
  }
}

// Reset password — verify OTP, update password, revoke all sessions
async function resetPassword(email, otp, newPassword) {
  const user = await User.unscoped().findOne({ where: { email } });
  if (!user) throw Object.assign(new Error('Invalid or expired code'), { status: 400 });

  const tokenHash = crypto.createHash('sha256').update(otp).digest('hex');
  const record = await PasswordResetToken.findOne({ where: { tokenHash, userId: user.id, usedAt: null } });

  if (!record || record.expiresAt < new Date()) {
    throw Object.assign(new Error('Invalid or expired code'), { status: 400 });
  }

  const hashed = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.update({ password: hashed });

  // Mark token as used
  await record.update({ usedAt: new Date() });

  // Revoke all refresh tokens — force re-login on all devices
  await tokenService.revokeAllUserTokens(user.id);
}

module.exports = { register, login, refresh, logout, verifyEmail, resendVerification, forgotPassword, verifyOtp, resetPassword };
