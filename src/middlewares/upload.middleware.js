"use strict";

const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const path = require("path");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// File filter (same as before)
const fileFilter = (req, file, cb) => {
  const allowedMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  const allowedExts = /jpeg|jpg|png|webp/;
  const validExt = allowedExts.test(
    path.extname(file.originalname).toLowerCase()
  );
  const validMime = allowedMimes.includes(file.mimetype);

  if (validExt && validMime) {
    return cb(null, true);
  }
  cb(new Error("Only jpg, jpeg, png and webp images are allowed"));
};

// Memory storage (we upload manually to Cloudinary)
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter,
});

// Avatar upload middleware (Recommended way)
const uploadAvatar = (req, res, next) => {
  upload.single("avatar")(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "No file uploaded" });
    }

    try {
      const result = await cloudinary.uploader.upload_stream(
        {
          folder: "gasp-zero/avatars",
          transformation: { width: 400, height: 400, crop: "fill" },
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
        },
        (error, result) => {
          if (error) {
            console.error("Cloudinary upload error:", error);
            return res
              .status(500)
              .json({ success: false, message: error.message });
          }

          req.cloudinaryResult = result; // Attach result to request
          next();
        }
      );

      // Pipe the buffer to the stream
      result.end(req.file.buffer);
    } catch (error) {
      console.error("Upload error:", error);
      return res.status(500).json({ success: false, message: "Upload failed" });
    }
  });
};

// Donation upload (you can keep similar or update the same way)
const uploadDonation = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
}).single("photo");

module.exports = {
  uploadAvatar,
  uploadDonation,
};
