const crypto = require('crypto');

const getKey = () => {
  const secret = process.env.JWT_SECRET || 'lsf-default-settings-encryption-key';
  return crypto.createHash('sha256').update(secret).digest();
};

const encryptSecret = (plainText) => {
  if (!plainText) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
};

const decryptSecret = (cipherText) => {
  if (!cipherText || !String(cipherText).includes(':')) return '';
  try {
    const [ivHex, tagHex, dataHex] = String(cipherText).split(':');
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
};

const maskSecret = (plainText) => {
  if (!plainText) return '';
  const str = String(plainText);
  if (str.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(12, str.length - 4))}${str.slice(-4)}`;
};

module.exports = { encryptSecret, decryptSecret, maskSecret };
