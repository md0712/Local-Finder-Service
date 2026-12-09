const jwt = require('jsonwebtoken');

const getJwtSecret = () =>
  process.env.JWT_SECRET || 'dev_fallback_jwt_secret_change_in_prod';

const generateToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = generateToken(user);
  const cookieDays = Number(process.env.COOKIE_EXPIRE || 7);

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: cookieDays * 24 * 60 * 60 * 1000,
  });

  const userObj = user.toObject ? user.toObject() : { ...user };
  delete userObj.password;

  return res.status(statusCode).json({
    success: true,
    message,
    token,
    user: userObj,
  });
};

module.exports = { generateToken, sendTokenResponse, getJwtSecret };
