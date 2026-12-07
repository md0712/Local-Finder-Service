const sendSMS = async ({ to, message }) => {
  // Dev-mode fallback when no SMS provider (e.g., Twilio) is configured
  console.info(`[SMS Dev Fallback] To: ${to} | Message: ${message}`);
  return { delivered: false, mode: 'dev-fallback' };
};

module.exports = { sendSMS };
