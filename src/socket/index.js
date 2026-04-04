'use strict';

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');
const { Conversation } = require('../models');

let _io = null;

/**
 * Initialize Socket.io — call once in server.js.
 */
function init(httpServer) {
  _io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // ─── JWT Auth Middleware ───────────────────────────────────
  _io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const decoded = jwt.verify(token, jwtConfig.access.secret, {
        issuer: 'gaspzero',
        audience: 'gaspzero-client',
      });
      socket.data.user = decoded; // { sub, email, roles, ... }
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  // ─── Connection Handler ────────────────────────────────────
  _io.on('connection', (socket) => {
    const userId = socket.data.user.sub;
    console.log(`[Socket] User ${userId} connected — socket ${socket.id}`);

    /**
     * Client emits: join_conversation
     * Payload: { reservationId }
     * Server: verifies user is a participant, then adds socket to room.
     */
    socket.on('join_conversation', async ({ reservationId } = {}) => {
      if (!reservationId) {
        return socket.emit('error', { message: 'reservationId is required' });
      }

      try {
        const conversation = await Conversation.findOne({ where: { reservationId } });

        if (!conversation) {
          return socket.emit('error', { message: 'Conversation not found' });
        }

        const isParticipant =
          conversation.donorId === userId || conversation.beneficiaryId === userId;

        if (!isParticipant) {
          return socket.emit('error', { message: 'Forbidden — not a participant' });
        }

        const room = `reservation:${reservationId}`;
        socket.join(room);
        socket.emit('joined', { room, conversationId: conversation.id });
        console.log(`[Socket] User ${userId} joined room ${room}`);
      } catch (err) {
        console.error('[Socket] join_conversation error:', err.message);
        socket.emit('error', { message: 'Failed to join conversation' });
      }
    });

    /**
     * Client emits: leave_conversation
     * Payload: { reservationId }
     */
    socket.on('leave_conversation', ({ reservationId } = {}) => {
      if (reservationId) {
        const room = `reservation:${reservationId}`;
        socket.leave(room);
        console.log(`[Socket] User ${userId} left room ${room}`);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] User ${userId} disconnected — ${reason}`);
    });
  });

  console.log('[Socket] Socket.io initialized');
  return _io;
}

/**
 * Get the Socket.io instance from anywhere in the app.
 * Safe to call — returns null if not initialized (won't crash).
 */
function getIO() {
  return _io;
}

/**
 * Emit a new_message event to all sockets in a reservation room.
 */
function emitNewMessage(reservationId, message) {
  if (!_io) return;
  _io.to(`reservation:${reservationId}`).emit('new_message', message);
}

module.exports = { init, getIO, emitNewMessage };
