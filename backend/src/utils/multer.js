const multer = require("multer");
const path = require("path");

const fileFilter = (req, file, cb) => {
  const allowedExtensions = /jpeg|jpg|png|webp|gif|stl|obj|zip/;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.test(ext) || file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Allowed: images (jpg, png, webp) or 3D files (stl, obj, zip)"), false);
  }
};

// Memory storage: Files stream directly to Cloudinary without writing anything to disk!
const storage = multer.memoryStorage();

const productUpload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter,
});

const userUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter,
});

const orderUpload = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 }, // 30MB for 3D photos/models
  fileFilter,
});

const categoryUpload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter,
});

module.exports = {
  productUpload,
  userUpload,
  orderUpload,
  categoryUpload,
};

