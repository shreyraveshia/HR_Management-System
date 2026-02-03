/**
 * Authentication Routes
 * 
 * Routes for user authentication and profile management
 */

import { Router } from 'express';
import {
    signup,
    login,
    verifyEmail,
    getCurrentUser,
    forgotPassword,
    resetPassword,
    logout,
    updateProfile,
    changePassword,
} from '../controllers/auth.controller';
import { isAuthenticated } from '../middlewares/auth.middleware';
import {
    validate,
    validateSignup,
    validateLogin,
    validateForgotPassword,
    validateResetPassword,
} from '../middlewares/validate.middleware';
import { authLimiter, passwordResetLimiter } from '../middlewares/rateLimiter.middleware';

const router = Router();

// =====================================
// PUBLIC ROUTES
// =====================================

/**
 * @route   POST /api/auth/signup
 * @desc    Register a new user
 * @access  Public
 */
router.post('/signup', authLimiter, validate(validateSignup), signup);

/**
 * @route   POST /api/auth/login
 * @desc    Login user and get token
 * @access  Public
 */
router.post('/login', authLimiter, validate(validateLogin), login);

/**
 * @route   GET /api/auth/verify-email/:token
 * @desc    Verify email address
 * @access  Public
 */
router.get('/verify-email/:token', verifyEmail);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Send password reset email
 * @access  Public
 */
router.post(
    '/forgot-password',
    passwordResetLimiter,
    validate(validateForgotPassword),
    forgotPassword
);

/**
 * @route   PUT /api/auth/reset-password/:token
 * @desc    Reset password with token
 * @access  Public
 */
router.put(
    '/reset-password/:token',
    passwordResetLimiter,
    validate(validateResetPassword),
    resetPassword
);

// =====================================
// PROTECTED ROUTES
// =====================================

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged-in user
 * @access  Private
 */
router.get('/me', isAuthenticated, getCurrentUser);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', isAuthenticated, logout);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', isAuthenticated, updateProfile);

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.put('/change-password', isAuthenticated, changePassword);

export default router;
