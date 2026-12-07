const path = require('path');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const uploadFile = async (file, folder = 'local-service-finder') => {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    const result = await cloudinary.uploader.upload(file.path, {
      folder,
      resource_type: 'auto',
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      provider: 'cloudinary',
    };
  }

  // Local uploads fallback
  const relativePath = file.path.split('uploads').pop().replace(/\\/g, '/');
  return {
    url: `/uploads${relativePath}`,
    publicId: path.basename(file.path),
    provider: 'local',
  };
};

module.exports = { uploadFile };
