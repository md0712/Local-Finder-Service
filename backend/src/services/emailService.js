const sendEmail = require('../utils/sendEmail');

const sendWelcomeEmail = async (user) => {
  return sendEmail({
    to: user.email,
    subject: 'Welcome to Local Service Finder',
    text: `Hi ${user.name}, welcome to Local Service Finder!`,
    html: `<p>Hi <strong>${user.name}</strong>,</p><p>Welcome to Local Service Finder. You can now discover and book verified service professionals near you.</p>`,
  });
};

const sendPasswordResetEmail = async (user, resetUrl) => {
  return sendEmail({
    to: user.email,
    subject: 'Password Reset Request - Local Service Finder',
    text: `Reset your password using this link: ${resetUrl}`,
    html: `<p>Hi ${user.name},</p><p>Click the link below to reset your password (valid for 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
  });
};

const sendBookingStatusEmail = async (user, booking, status) => {
  return sendEmail({
    to: user.email,
    subject: `Booking ${status} - Local Service Finder`,
    text: `Your booking #${booking._id} status is now: ${status}.`,
    html: `<p>Hi ${user.name},</p><p>Your booking <strong>#${booking._id}</strong> status has been updated to <strong>${status}</strong>.</p>`,
  });
};

module.exports = {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendBookingStatusEmail,
};
