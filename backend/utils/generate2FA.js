const speakeasy = require('speakeasy');
const QRCode = require('qrcode');

const generate2FASecret = (email) => {
  const secret = speakeasy.generateSecret({
    name: `SecureAuth MERN:${email}`,
    issuer: 'SecureAuth MERN',
  });
  return secret;
};

const generateQRCodeDataURL = async (otpauthUrl) => {
  try {
    return await QRCode.toDataURL(otpauthUrl);
  } catch (error) {
    throw new Error('Failed to generate QR Code');
  }
};

const verify2FAToken = (secret, token) => {
  return speakeasy.totp.verify({
    secret: secret,
    encoding: 'base32',
    token: token,
    window: 1, // Allow 1-step window deviation (30 seconds before/after)
  });
};

module.exports = {
  generate2FASecret,
  generateQRCodeDataURL,
  verify2FAToken,
};
