const cloudinary = require("cloudinary").v2;
const fs = require("fs");
const path = require("path");

const isConfigured = Boolean(
  process.env.CLOUDINARY_URL ||
  (process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET)
);

if (isConfigured) {
  if (process.env.CLOUDINARY_URL) {
    cloudinary.config({
      cloudinary_url: process.env.CLOUDINARY_URL,
      secure: true,
    });
  } else {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }
  const cfg = cloudinary.config();
  console.log(`[Cloudinary] Connected successfully to cloud: ${cfg.cloud_name || "configured"}`);
} else {
  console.log("[Cloudinary] Credentials not set. Operating in local filesystem fallback mode.");
}

/**
 * Upload a single file (from multer memory buffer or disk) directly to Cloudinary.
 *
 * @param {Object} file - Multer file object (has .buffer or .path)
 * @param {string} folder - 'products', 'categories', 'orders', 'users'
 * @returns {Promise<string>} Permanent CDN URL
 */
const uploadSingle = async (file, folder = "products") => {
  if (!file) return "";

  if (!isConfigured) {
    const filename = file.filename || file.originalname || "image";
    return `/uploads/${folder}/${filename}`;
  }

  // 1. Direct memory buffer stream upload (ZERO disk usage)
  if (file.buffer) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `prime3d/${folder}`,
          resource_type: "auto",
        },
        (error, result) => {
          if (error) {
            console.error(`[Cloudinary] Stream upload failed for ${file.originalname}:`, error.message);
            return reject(error);
          }
          resolve(result.secure_url);
        }
      );
      stream.end(file.buffer);
    });
  }

  // 2. Fallback if file was saved to temporary disk path
  if (file.path && fs.existsSync(file.path)) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: `prime3d/${folder}`,
        resource_type: "auto",
      });

      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        // Ignore unlink error
      }

      return result.secure_url;
    } catch (error) {
      console.error(`[Cloudinary] File upload failed for ${file.filename}:`, error.message);
      return `/uploads/${folder}/${file.filename}`;
    }
  }

  return "";
};

/**
 * Upload multiple multer files to Cloudinary in parallel.
 *
 * @param {Array} files - Array of multer file objects
 * @param {string} folder - 'products', 'categories', 'orders'
 * @returns {Promise<string[]>} Array of permanent URLs
 */
const uploadMultiple = async (files, folder = "products") => {
  if (!Array.isArray(files) || files.length === 0) return [];
  const uploadPromises = files.map((file) => uploadSingle(file, folder));
  return Promise.all(uploadPromises);
};

/**
 * Delete an asset from Cloudinary by URL, if it's a Cloudinary asset.
 *
 * @param {string} url - e.g. https://res.cloudinary.com/.../prime3d/products/abc.jpg
 */
const deleteCloudinaryAsset = async (url) => {
  if (!url || typeof url !== "string" || !isConfigured) return;
  if (!url.includes("cloudinary.com")) return;

  try {
    // Extract public_id from URL: between /upload/(v\d+/)? and .extension
    const matches = url.match(/\/upload\/(?:v\d+\/)?(.+?)\.[a-zA-Z0-9]+$/);
    if (matches && matches[1]) {
      const publicId = matches[1];
      await cloudinary.uploader.destroy(publicId);
      console.log(`[Cloudinary] Deleted cloud asset: ${publicId}`);
    }
  } catch (err) {
    console.warn(`[Cloudinary] Failed to delete asset ${url}:`, err.message);
  }
};

module.exports = {
  isConfigured,
  uploadSingle,
  uploadMultiple,
  deleteCloudinaryAsset,
};
