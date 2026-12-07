const nodemailer = require('nodemailer');

const sendEmail = async ({ to, subject, html, text }) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;

  if (!SMTP_USER || !SMTP_PASS) {
    console.info(`[Email Dev Fallback] To: ${to} | Subject: ${subject}`);
    return { delivered: false, mode: 'dev-fallback' };
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST || 'smtp.gmail.com',
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  const info = await transporter.sendMail({
    from: EMAIL_FROM || `"Local Service Finder" <${SMTP_USER}>`,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, messageId: info.messageId };
};

module.exports = sendEmail;
