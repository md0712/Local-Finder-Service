const fs = require('fs');
const path = require('path');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const uploadFile = async (file, folder = 'lsf/uploads') => {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    const result = await cloudinary.uploader.upload(file.path, {
      folder,
      resource_type: 'auto',
    });
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    return {
      url: result.secure_url,
      publicId: result.public_id,
      provider: 'cloudinary',
    };
  }

  const uploadsBase = path.resolve(__dirname, '../../../uploads');
  const relative = path.relative(uploadsBase, file.path).replace(/\\/g, '/');
  return {
    url: `/uploads/${relative}`,
    publicId: null,
    provider: 'local',
  };
};

module.exports = { uploadFile };
