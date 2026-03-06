'use strict';

const bcrypt = require('bcryptjs');
const { User } = require('../models');
const tokenService = require('./token.service');

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;

function buildPayload(user) {
  return { sub: user.id, email: user.email, role: user.role };
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phoneNumber: user.phoneNumber ?? null,
    role: user.role,
    reputationScore: user.reputationScore,
    createdAt: user.createdAt,
  };
}

// Register — hash password, prevent duplicate email, return tokens
async function register({ name, email, password, phoneNumber }) {
  const existing = await User.unscoped().findOne({ where: { email } });
  if (existing) throw Object.assign(new Error('Email already in use'), { status: 409 });

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password: hashed, phoneNumber: phoneNumber || null });

  const payload = buildPayload(user);
  const accessToken = tokenService.signAccessToken(payload);
  const refreshToken = await tokenService.createRefreshToken(user.id);

  return { user: sanitizeUser(user), accessToken, refreshToken };
}

// Login — validate credentials, return tokens
async function login({ email, password }) {
  const user = await User.scope('withPassword').findOne({ where: { email } });
  if (!user) throw Object.assign(new Error('Invalid email or password'), { status: 401 });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw Object.assign(new Error('Invalid email or password'), { status: 401 });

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

  const user = await User.findByPk(decoded.sub);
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

module.exports = { register, login, refresh, logout };
