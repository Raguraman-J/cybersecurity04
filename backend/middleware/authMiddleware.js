const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token = req.cookies.accessToken;

  // Fallback to Bearer Token in Authorization header if present
  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided',
      code: 'NO_TOKEN',
    });
  }

  try {
    const decoded = jwt.verify(token, jwtConfig.accessSecret);

    // Fetch user and attach to request
    req.user = await User.findById(decoded.id);

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists',
        code: 'USER_NOT_FOUND',
      });
    }

    next();
  } catch (error) {
    console.error(`[Auth Middleware] JWT Validation Error: ${error.message}`);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Access token expired',
        code: 'TOKEN_EXPIRED', // Crucial signal for Axios interceptor to invoke /refresh
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Not authorized, invalid token',
      code: 'INVALID_TOKEN',
    });
  }
};

const optionalProtect = async (req, res, next) => {
  let token = req.cookies.accessToken;

  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(); // Proceed without req.user
  }

  try {
    const decoded = jwt.verify(token, jwtConfig.accessSecret);
    req.user = await User.findById(decoded.id);
    next();
  } catch (error) {
    // If token is invalid or expired, we don't throw error but proceed without setting req.user
    next();
  }
};

const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action',
      });
    }
    next();
  };
};

module.exports = {
  protect,
  optionalProtect,
  restrictTo,
};
