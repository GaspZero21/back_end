'use strict';

const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const path = require('path');
const { Readable } = require('stream');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ─── File filter ───────────────────────────────────────────
const fileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/octet-stream'];
  const allowedExts  = /jpeg|jpg|png|webp/;
  const validExt  = allowedExts.test(path.extname(file.originalname).toLowerCase());
  const validMime = allowedMimes.includes(file.mimetype);
  if (validExt && validMime) cb(null, true);
  else cb(new Error('Only images are allowed (jpeg, jpg, png, webp)'));
};

// ─── Keep file in memory — we stream it to Cloudinary ─────
const memoryStorage = multer.memoryStorage();

// ─── Helper — upload buffer to Cloudinary ─────────────────
const uploadToCloudinary = (buffer, options) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    Readable.from(buffer).pipe(stream);
  });
};

// ─── Avatar upload ─────────────────────────────────────────
const uploadAvatarRaw = multer({
  storage: memoryStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter,
}).single('avatar');

const uploadAvatar = (req, res, next) => {
  uploadAvatarRaw(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file) return next(); // let controller handle missing file
    try {
      const result = await uploadToCloudinary(req.file.buffer, {
        folder: 'gaspzero/avatars',
        transformation: [{ width: 400, height: 400, crop: 'fill' }],
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      });
      req.file.path = result.secure_url;
      next();
    } catch (error) {
      console.error('[Cloudinary] Avatar upload error:', error.message);
      return res.status(500).json({ success: false, message: 'Upload failed' });
    }
  });
};

// ─── Donation photo upload ─────────────────────────────────
const uploadDonationRaw = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
}).single('photo');

const uploadDonation = (req, res, next) => {
  uploadDonationRaw(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file) return next(); // let controller handle missing file
    try {
      const result = await uploadToCloudinary(req.file.buffer, {
        folder: 'gaspzero/donations',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      });
      req.file.path = result.secure_url;
      next();
    } catch (error) {
      console.error('[Cloudinary] Donation upload error:', error.message);
      return res.status(500).json({ success: false, message: 'Upload failed' });
    }
  });
};

module.exports = { uploadAvatar, uploadAvatarRaw, uploadDonation, uploadDonationRaw };
