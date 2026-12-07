export const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(String(email || '').trim());

export const isValidPhone = (phone) => String(phone || '').replace(/\D/g, '').length >= 10;

export const isStrongPassword = (password) => String(password || '').length >= 6;
