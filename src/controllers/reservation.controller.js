'use strict';

const reservationService = require('../services/reservation.service');

const create = async (req, res, next) => {
  try {
    const reservation = await reservationService.requestReservation(req.user.sub, req.body.donationId, req.body.requestedQuantity);
    return res.status(201).json({ success: true, message: 'Reservation requested', data: { reservation } });
  } catch (err) { next(err); }
};

const list = async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await reservationService.getMyReservations(req.user.sub, { page, limit });
    return res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const reservation = await reservationService.getReservation(req.params.id, req.user.sub);
    return res.status(200).json({ success: true, data: { reservation } });
  } catch (err) { next(err); }
};

const confirm = async (req, res, next) => {
  try {
    const reservation = await reservationService.confirmReservation(req.params.id, req.user.sub);
    return res.status(200).json({ success: true, message: 'Reservation confirmed', data: { reservation } });
  } catch (err) { next(err); }
};

const cancel = async (req, res, next) => {
  try {
    await reservationService.cancelReservation(req.params.id, req.user.sub, req.body.reason);
    return res.status(200).json({ success: true, message: 'Reservation cancelled' });
  } catch (err) { next(err); }
};

const complete = async (req, res, next) => {
  try {
    const reservation = await reservationService.completeReservation(req.params.id, req.user.sub);
    return res.status(200).json({ success: true, message: 'Reservation completed', data: { reservation } });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const reservation = await reservationService.updateReservation(req.params.id, req.user.sub, req.body.requestedQuantity);
    return res.status(200).json({ success: true, message: 'Reservation updated', data: { reservation } });
  } catch (err) { next(err); }
};

const adminList = async (req, res, next) => {
  try {
    const { status, page, limit } = req.query;
    const result = await reservationService.getAllReservations({ status, page, limit });
    return res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
};

module.exports = { create, list, getOne, confirm, cancel, complete, update, adminList };
