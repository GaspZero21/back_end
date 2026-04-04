'use strict';

const donationService = require('../services/donation.service');

const create = async (req, res, next) => {
  try {
    const donation = await donationService.createDonation(req.user.sub, req.body);
    return res.status(201).json({ success: true, message: 'Donation created', data: { donation } });
  } catch (err) { next(err); }
};

const list = async (req, res, next) => {
  try {
    const { page, limit, category, isUrgent, search } = req.query;
    const result = await donationService.listDonations({ page, limit, category, isUrgent, search });
    return res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const donation = await donationService.getDonation(req.params.id);
    return res.status(200).json({ success: true, data: { donation } });
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const donation = await donationService.updateDonation(req.params.id, req.user.sub, req.body);
    return res.status(200).json({ success: true, message: 'Donation updated', data: { donation } });
  } catch (err) { next(err); }
};

const cancel = async (req, res, next) => {
  try {
    await donationService.cancelDonation(req.params.id, req.user.sub);
    return res.status(200).json({ success: true, message: 'Donation cancelled' });
  } catch (err) { next(err); }
};

const myDonations = async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await donationService.getMyDonations(req.user.sub, { page, limit });
    return res.status(200).json({ success: true, data: result });
  } catch (err) { next(err); }
};

module.exports = { create, list, getOne, update, cancel, myDonations };
