'use strict';

const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;
const path = require('path');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const fileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/octet-stream'];
  const allowedExts  = /jpeg|jpg|png|webp/;
  const validExt  = allowedExts.test(path.extname(file.originalname).toLowerCase());
  const validMime = allowedMimes.includes(file.mimetype);

  if (validExt && validMime) {
    cb(null, true);
  } else {
    cb(new Error('Only images are allowed (jpeg, jpg, png, webp)'));
  }
};

// ─── Avatar storage ────────────────────────────────────────
const avatarStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'gaspzero/avatars',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 400, height: 400, crop: 'fill' }],
  },
});

const uploadAvatarRaw = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter,
}).single('avatar');

const uploadAvatar = (req, res, next) => {
  uploadAvatarRaw(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    next();
  });
};

// ─── Donation photo storage ─────────────────────────────────
const donationStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'gaspzero/donations',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  },
});

const uploadDonationRaw = multer({
  storage: donationStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
}).single('photo');

const uploadDonation = (req, res, next) => {
  uploadDonationRaw(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    next();
  });
};

module.exports = { uploadAvatar, uploadAvatarRaw, uploadDonation, uploadDonationRaw };
