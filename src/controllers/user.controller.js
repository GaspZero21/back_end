'use strict';

const userService = require('../services/user.service');
const roleService = require('../services/role.service');
const tokenService = require('../services/token.service');
const { User } = require('../models');

const getMe = async (req, res, next) => {
  try {
    const user = await userService.getUserProfile(req.user.sub);
    return res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};

const getPublicProfile = async (req, res, next) => {
  try {
    const user = await userService.getPublicProfile(req.params.id);
    return res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, avatar, bio, city, userType, phoneNumber } = req.body;
    const user = await userService.updateProfile(req.user.sub, { name, avatar, bio, city, userType, phoneNumber });
    return res.status(200).json({ success: true, message: 'Profile updated', data: { user } });
  } catch (err) {
    next(err);
  }
};

const updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'no file uploaded' });
    }
    const avatarUrl = req.file.path;
    const result = await userService.updateAvatar(req.user.sub, avatarUrl);
    return res.status(200).json({ success: true, message: 'avatar updated', data: result });
  } catch (err) {
    next(err);
  }
};

const updatePreferences = async (req, res, next) => {
  try {
    const { preferred_categories, notification_radius_km, urgent_only } = req.body;
    const preferences = await userService.upsertPreferences(req.user.sub, {
      preferred_categories,
      notification_radius_km,
      urgent_only,
    });
    return res.status(200).json({ success: true, message: 'Preferences updated', data: { preferences } });
  } catch (err) {
    next(err);
  }
};

const getReputation = async (req, res, next) => {
  try {
    const reputation = await userService.getUserReputation(req.params.id);
    return res.status(200).json({ success: true, data: reputation });
  } catch (err) {
    next(err);
  }
};

const addRole = async (req, res, next) => {
  try {
    const user = await roleService.addUserRole(req.user.sub, req.body.role);
    const roles = user.roles.map((r) => r.name);

    // Issue fresh tokens so the new role is reflected immediately
    const payload = { sub: user.id, email: user.email, roles, isActive: user.isActive, isBanned: user.isBanned };
    const accessToken = tokenService.signAccessToken(payload);
    const refreshToken = await tokenService.createRefreshToken(user.id);

    return res.status(200).json({
      success: true,
      message: `Role ${req.body.role} added successfully`,
      data: { roles, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};

const removeRole = async (req, res, next) => {
  try {
    const user = await roleService.removeUserRole(req.user.sub, req.body.role);
    const roles = user.roles.map((r) => r.name);

    // Issue fresh tokens so the removed role is no longer in the JWT
    const payload = { sub: user.id, email: user.email, roles, isActive: user.isActive, isBanned: user.isBanned };
    const accessToken = tokenService.signAccessToken(payload);
    const refreshToken = await tokenService.createRefreshToken(user.id);

    return res.status(200).json({
      success: true,
      message: `Role ${req.body.role} removed successfully`,
      data: { roles, accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
};
const updateFcmToken = async (req, res, next) => {
  try {
    const fcmToken = req.body?.fcmToken; 
    if (!fcmToken) {
      return res.status(400).json({ 
        success: false, 
        message: 'fcmToken is required' 
      });
    }
    const user = await User.findByPk(req.user.sub);
    await user.update({ fcmToken });
    return res.status(200).json({ 
      success: true, 
        message: 'FCM token updated' 
    });
  } catch (err) {
    next(err);
  }
};
const updateLocation = async(req,res,next)=>{
try{
  const {latitude,longitude} = req.body;
  if(!latitude || !longitude){
    return res.status(400).json({success:false,message:'latitude and longitude are required'});
  }
  const user = await User.findByPk(req.user.sub);
  await user.update({latitude:parseFloat(latitude),longitude:parseFloat(longitude)});
  return res.status(200).json({success:true,message:'Location updated'});
}catch(err){
  next(err);
}

};

module.exports = { getMe, getPublicProfile, updateProfile, updateAvatar, updatePreferences, getReputation, addRole, removeRole, updateFcmToken,updateLocation };