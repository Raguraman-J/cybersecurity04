const dotenv = require('dotenv');
dotenv.config();

const jwtConfig = {
  accessSecret: process.env.JWT_ACCESS_SECRET,
  refreshSecret: process.env.JWT_REFRESH_SECRET,
  accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
};

// Validate that critical secrets are set in production
if (process.env.NODE_ENV === 'production') {
  if (!jwtConfig.accessSecret || jwtConfig.accessSecret === 'supersecure_jwt_access_secret_key_9876543210_abcdefgh') {
    console.warn('[Security Warning] Using default or empty JWT_ACCESS_SECRET in production!');
  }
  if (!jwtConfig.refreshSecret || jwtConfig.refreshSecret === 'supersecure_jwt_refresh_secret_key_0123456789_hgfedcba') {
    console.warn('[Security Warning] Using default or empty JWT_REFRESH_SECRET in production!');
  }
}

module.exports = jwtConfig;
