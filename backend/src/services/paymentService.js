const crypto = require('crypto');
const Razorpay = require('razorpay');

const isRazorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const getRazorpayInstance = () => {
  if (!isRazorpayConfigured()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const createOrder = async ({ amount, currency = 'INR', receipt }) => {
  const instance = getRazorpayInstance();
  if (!instance) {
    return {
      id: `order_dev_${Date.now()}`,
      amount: Math.round(amount * 100),
      currency,
      receipt,
      gateway: 'dev-fallback',
    };
  }

  const order = await instance.orders.create({
    amount: Math.round(amount * 100), // paise
    currency,
    receipt,
  });

  return { ...order, gateway: 'razorpay' };
};

const verifySignature = ({ razorpayOrderId, razorpayPaymentId, razorpaySignature, gateway }) => {
  if (gateway === 'dev-fallback' && !isRazorpayConfigured()) {
    return Boolean(razorpayOrderId && razorpayPaymentId);
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return expectedSignature === razorpaySignature;
};

const calculateCommission = (amount) => {
  const rate = Number(process.env.PLATFORM_COMMISSION_PERCENT || 10);
  const platformCommission = Number(((amount * rate) / 100).toFixed(2));
  const providerPayout = Number((amount - platformCommission).toFixed(2));
  return { platformCommission, providerPayout, rate };
};

module.exports = {
  isRazorpayConfigured,
  createOrder,
  verifySignature,
  calculateCommission,
};
