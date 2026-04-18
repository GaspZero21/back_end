'use strict';

const adminService = require('../services/admin.service');
const roleService = require('../services/role.service');
const donationService = require('../services/donation.service');

const listUsers = async (req, res, next) => {
  try {
    const page  = parseInt(req.query.page,  10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const result = await adminService.listUsers({ page, limit });
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

const getUser = async (req, res, next) => {
  try {
    const user = await adminService.getUser(req.params.id);
    return res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const user = await adminService.createUser({ name, email, password, role }, req.user.roles);
    return res.status(201).json({ success: true, message: 'User created', data: { user } });
  } catch (err) {
    next(err);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    await adminService.deleteUser(req.params.id);
    return res.status(200).json({ success: true, message: 'User deleted' });
  } catch (err) {
    next(err);
  }
};

const promoteToFoodSaver = async (req, res, next) => {
  try {
    const user = await roleService.promoteToFoodSaver(req.params.id);
    return res.status(200).json({ success: true, message: 'User promoted to Food Saver', data: { user } });
  } catch (err) {
    next(err);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const { isActive, isBanned } = req.body;
    const user = await roleService.updateUserStatus(req.params.id, { isActive, isBanned });
    return res.status(200).json({ success: true, message: 'User status updated', data: { user } });
  } catch (err) {
    next(err);
  }
};

const assignRole = async (req, res, next) => {
  try {
    const user = await roleService.assignAnyRole(req.params.id, req.body.role);
    return res.status(200).json({
      success: true,
      message: `Role ${req.body.role} assigned`,
      data: { roles: user.roles.map((r) => r.name) },
    });
  } catch (err) {
    next(err);
  }
};

const revokeRole = async (req, res, next) => {
  try {
    const user = await roleService.revokeAnyRole(req.params.id, req.body.role);
    return res.status(200).json({
      success: true,
      message: `Role ${req.body.role} revoked`,
      data: { roles: user.roles.map((r) => r.name) },
    });
  } catch (err) {
    next(err);
  }
};

const setDonationVisibility = async (req, res, next) => {
  try {
    const { isHidden } = req.body;
    if (typeof isHidden !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isHidden must be a boolean' });
    }
    const donation = await donationService.setDonationVisibility(req.params.id, isHidden);
    const message = isHidden ? 'Donation hidden' : 'Donation made visible';
    return res.status(200).json({ success: true, message, data: { donation } });
  } catch (err) {
    next(err);
  }
};

module.exports = { listUsers, getUser, createUser, deleteUser, promoteToFoodSaver, updateUserStatus, assignRole, revokeRole, setDonationVisibility };