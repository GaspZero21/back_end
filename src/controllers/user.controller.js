'use strict';

const userService = require('../services/user.service');

const getMe = async (req, res, next) => {
  try {
    const user = await userService.getUserProfile(req.user.sub);
    return res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};

const getPublicProfile = async(req, res,next)=>{
  try{

    const user = await userService.getPublicProfile(req.params.id);
    return res.status(200).json({success:true, data:{user}}  );

  }catch(err){
    next(err); }


};

const updateProfile = async (req, res, next) => {
  try {
    const { name, avatar, bio,city,userType } = req.body;
    const user = await userService.updateProfile(req.user.sub, { name, avatar, bio,city,userType });
    return res.status(200).json({ success: true, message: 'Profile updated', data: { user } });
  } catch (err) {
    next(err);
  }
};

const updateAvatar = async (req,res,next) =>{
 try{
   if (!req.file) {
  return res.status(400).json({success:false,message:'no file uploaded'});
 }
     const avatarUrl =`/uploads/avatars/${req.file.filename}`;
     const result= await userService.updateAvatar(req.user.sub, avatarUrl)
 return res.status(200).json({success:true, message:'avatar updated',data:result});
 }catch(err){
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

module.exports = { getMe, updateProfile, updateAvatar, getPublicProfile, updatePreferences, getReputation };
