const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ApiError = require('../utils/ApiError');

const uploadsRoot = path.resolve(__dirname, '../../../uploads');

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let subFolder = 'services';
    if (file.fieldname === 'avatar') subFolder = 'profiles';
    if (file.fieldname === 'documents') subFolder = 'documents';
    if (file.fieldname === 'media') subFolder = 'chat';
    const dest = path.join(uploadsRoot, subFolder);
    ensureDir(dest);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedImageTypes = /jpeg|jpg|png|webp|gif/;
  const allowedAudioTypes = /webm|ogg|mp3|wav|m4a/;
  const allowedDocTypes = /jpeg|jpg|png|pdf/;
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');

  if (file.fieldname === 'documents') {
    if (allowedDocTypes.test(ext)) return cb(null, true);
    return cb(new ApiError(400, 'Documents must be JPG, PNG, or PDF files'));
  }

  if (file.fieldname === 'media') {
    if (
      allowedImageTypes.test(ext) ||
      allowedAudioTypes.test(ext) ||
      file.mimetype?.startsWith('image/') ||
      file.mimetype?.startsWith('audio/')
    ) {
      return cb(null, true);
    }
    return cb(new ApiError(400, 'Chat media must be an image or audio file'));
  }

  if (allowedImageTypes.test(ext)) {
    return cb(null, true);
  }
  return cb(new ApiError(400, 'Only JPG, JPEG, PNG, and WEBP images are allowed'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max per file
  },
});

module.exports = upload;
