'use strict';
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
 

const storage = multer.diskStorage({
    destination:(req,file,cb)=>{
        cb(null,'uploads/avatars/');
    },
       filename:(req,file,cb)=>{
        const unique= crypto.randomBytes(16).toString('hex');
        const ext= path.extname(file.originalname);
        cb(null,`${unique}${ext}`); 
    }
});
const fileFilter = (req, file, cb) => {
  console.log('File received:', {
    originalname: file.originalname,
    mimetype: file.mimetype,
    fieldname: file.fieldname,
  });

  const allowedMimes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'application/octet-stream', // Flutter sends this
  ];

  const allowedExts = /jpeg|jpg|png|webp/;
  const validExt = allowedExts.test(
    path.extname(file.originalname).toLowerCase()
  );
  const validMime = allowedMimes.includes(file.mimetype);

  if (validExt && validMime) {
    cb(null, true);
  } else {
    cb(new Error('Only images allowed'));
  }
};
const uploadAvatarRaw = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter
}).single('avatar');

const uploadAvatar = (req, res, next) => {
  uploadAvatarRaw(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }
    next();
  });
};

//donations 
 
const donationstorage = multer.diskStorage({
    destination:(req,file,cb)=>{
        cb(null,'uploads/donations/');
    },
       filename:(req,file,cb)=>{
        const unique= crypto.randomBytes(16).toString('hex');
        const ext= path.extname(file.originalname);
        cb(null,`${unique}${ext}`); 
    }
});

const uploadDonationRaw = multer({ storage: donationstorage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter }).single('photo');
const uploadDonation = (req, res, next) => {
  uploadDonationRaw(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message, // "Only images allowed"
      });
    }
    next();
  });
};


module.exports={uploadAvatar, uploadDonation,uploadDonationRaw,uploadAvatarRaw};