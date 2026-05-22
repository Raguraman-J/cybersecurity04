const User = require('../models/User');
const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');
const { sendTokens, clearTokens } = require('../utils/tokenGenerator');
const { generate2FASecret, generateQRCodeDataURL, verify2FAToken } = require('../utils/generate2FA');
const { sendWelcomeEmail, send2FAEnabledEmail } = require('../utils/emailService');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  const { name, email, password } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address already exists',
        errors: { email: 'Email is already registered' },
      });
    }

    // Create user (password is automatically hashed via Mongoose pre-save hook)
    const user = await User.create({
      name,
      email,
      password,
    });

    // Send welcome email notification
    await sendWelcomeEmail(user.email, user.name);

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Please log in.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    // Must explicitly select password as select is false by default
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Verify password matches
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if user has enabled 2FA
    if (user.twoFactorEnabled) {
      return res.status(200).json({
        success: true,
        requires2FA: true,
        userId: user._id,
        message: 'Two-Factor Authentication required',
      });
    }

    // Session generation
    sendTokens(res, user);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user / clear cookies
// @route   POST /api/auth/logout
// @access  Private
const logout = async (req, res, next) => {
  try {
    clearTokens(res);
    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    // req.user is already populated by authMiddleware.protect
    res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        twoFactorEnabled: req.user.twoFactorEnabled,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh session tokens
// @route   POST /api/auth/refresh
// @access  Public
const refresh = async (req, res, next) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      message: 'Session expired, no refresh token provided',
    });
  }

  try {
    const decoded = jwt.verify(refreshToken, jwtConfig.refreshSecret);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Session invalid, user not found',
      });
    }

    // Issue new Access + Refresh tokens, rotating session identifiers
    sendTokens(res, user);

    res.status(200).json({
      success: true,
      message: 'Tokens refreshed successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    console.error(`[Refresh Controller] Error: ${error.message}`);
    return res.status(401).json({
      success: false,
      message: 'Session invalid or expired',
    });
  }
};

// @desc    Initiate/Enable 2FA
// @route   POST /api/auth/enable-2fa
// @access  Private
const enable2FA = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Generate speakeasy key
    const secret = generate2FASecret(user.email);

    // Save temporary 2FA secret in user's document
    user.twoFactorSecret = secret.base32;
    // Keep twoFactorEnabled false until they verify the first code
    user.twoFactorEnabled = false;
    await user.save();

    // Generate QR Code URL
    const qrCode = await generateQRCodeDataURL(secret.otpauth_url);

    res.status(200).json({
      success: true,
      message: '2FA initialization successful. Please scan QR code.',
      secret: secret.base32,
      qrCode,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify 2FA token (Double path: Authenticating user or 2FA login verification)
// @route   POST /api/auth/verify-2fa
// @access  Public / Private
const verify2FA = async (req, res, next) => {
  const { token, userId } = req.body;

  try {
    let user;

    // PATH 1: User is already logged in (enable 2FA activation flow)
    if (req.user) {
      user = await User.findById(req.user.id).select('+twoFactorSecret');
    } 
    // PATH 2: User is authenticating from login prompt (2FA verification flow)
    else if (userId) {
      user = await User.findById(userId).select('+twoFactorSecret');
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User session or id not found',
      });
    }

    if (!user.twoFactorSecret) {
      return res.status(400).json({
        success: false,
        message: '2FA setup was not initiated. Please request enabling first.',
      });
    }

    // Verify secret
    const isValid = verify2FAToken(user.twoFactorSecret, token);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code. Please try again.',
      });
    }

    // If PATH 1: toggle user 2FA status to active
    if (req.user) {
      user.twoFactorEnabled = true;
      await user.save();

      // Send 2FA confirmation email
      await send2FAEnabledEmail(user.email, user.name);

      return res.status(200).json({
        success: true,
        message: 'Two-Factor Authentication enabled successfully',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          twoFactorEnabled: user.twoFactorEnabled,
        },
      });
    }

    // If PATH 2: Complete the login sequence since TOTP was correct
    sendTokens(res, user);

    res.status(200).json({
      success: true,
      message: '2FA login verification successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  refresh,
  enable2FA,
  verify2FA,
};
