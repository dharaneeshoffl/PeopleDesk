import multer from "multer";

// ========================================
// ALLOWED IMAGE TYPES
// ========================================

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

// ========================================
// MEMORY STORAGE
// ========================================

// Store image temporarily in memory
// before uploading to Amazon S3.

const storage = multer.memoryStorage();

// ========================================
// FILE VALIDATION
// ========================================

const fileFilter = (req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    return cb(null, true);
  }

  const error = new Error("Only JPG, PNG and WEBP images are allowed.");

  error.status = 400;

  return cb(error, false);
};

// ========================================
// MULTER CONFIGURATION
// ========================================

const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 10,
  },

  fileFilter,
});

// ========================================
// EMPLOYEE IMAGE UPLOAD MIDDLEWARE
// ========================================

export const uploadEmployeeMiddleware = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "Image size must not exceed 5 MB.",
        });
      }

      if (error.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({
          success: false,
          message: "Invalid upload field. Use the image field.",
        });
      }

      if (error.code === "LIMIT_FILE_COUNT") {
        return res.status(400).json({
          success: false,
          message: "Only one image is allowed.",
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(error.status || 400).json({
      success: false,
      message: error.message || "Image upload failed.",
    });
  });
};

export default upload;
