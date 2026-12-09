const sendEmail = require('../utils/sendEmail');

const sendWelcomeEmail = async (user) => {
  if (!user?.email) return;
  await sendEmail({
    to: user.email,
    subject: 'Welcome to Local Service Finder',
    text: `Hi ${user.name}, welcome to Local Service Finder!`,
    html: `<p>Hi <strong>${user.name}</strong>, welcome to Local Service Finder!</p>`,
  });
};

const sendPasswordResetEmail = async (user, resetUrl) => {
  if (!user?.email) return;
  await sendEmail({
    to: user.email,
    subject: 'Password Reset - Local Service Finder',
    text: `Reset your password using this link: ${resetUrl}`,
    html: `<p>Reset your password using this link: <a href="${resetUrl}">${resetUrl}</a></p>`,
  });
};

const sendBookingStatusEmail = async (user, booking, status) => {
  if (!user?.email) return;
  await sendEmail({
    to: user.email,
    subject: `Booking ${status} - Local Service Finder`,
    text: `Your booking (${booking._id}) status is now ${status}.`,
    html: `<p>Your booking (<code>${booking._id}</code>) status is now <strong>${status}</strong>.</p>`,
  });
};

module.exports = {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendBookingStatusEmail,
};
