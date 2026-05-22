const express = require('express');
const router = express.Router();
const {
  register,
  login,
  logout,
  getMe,
  refresh,
  enable2FA,
  verify2FA,
} = require('../controllers/authController');
const { protect, optionalProtect } = require('../middleware/authMiddleware');
const {
  registerValidation,
  loginValidation,
  verify2FAValidation,
} = require('../middleware/validationMiddleware');

// Public authentication routes
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.post('/refresh', refresh);

// 2FA verification can be accessed in either authenticated or non-authenticated contexts
router.post('/verify-2fa', optionalProtect, verify2FAValidation, verify2FA);

// Protected routes (require valid Access JWT cookie or Bearer authorization header)
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.post('/enable-2fa', protect, enable2FA);

module.exports = router;
