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
const fileFilter=(req,file,cb)=>{
    const allowed= /jpeg|jpg|png|webp/;
    const validExt = allowed.test(path.extname(file.originalname).toLowerCase());
    const validMime = allowed.test(file.mimetype);
    if (validExt && validMime){
        cb(null,true);
    }else{
        cb(new Error('Only images allowed'));
    }
    };

const uploadAvatar= multer ({storage,limits:{fileSize: 2*1024*1024},fileFilter}).single('avatar');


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

const uploadDonation = multer({ storage: donationstorage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter }).single('photo');


module.exports={uploadAvatar, uploadDonation};