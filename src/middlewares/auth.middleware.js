'use strict';

const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, jwtConfig.access.secret, {
      issuer: 'gaspzero',
      audience: 'gaspzero-client',
    });

    if (decoded.isBanned) {
      return res.status(403).json({ success: false, message: 'Your account has been banned' });
    }
    if (!decoded.isActive) {
      return res.status(403).json({ success: false, message: 'Your account is inactive' });
    }

    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Access token expired' });
    }
    return res.status(401).json({ success: false, message: 'Invalid access token' });
  }
};

module.exports = { authenticateToken };
