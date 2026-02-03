/**
 * Rate Limiter Middleware
 * 
 * Protects API from abuse with rate limiting:
 * - General API: 100 requests per 15 minutes
 * - Auth routes: 5 requests per 15 minutes
 * - Password reset: 3 requests per hour
 */

import rateLimit, { Options } from 'express-rate-limit';
import { Request, Response } from 'express';

// =====================================
// RATE LIMIT CONFIGURATIONS
// =====================================

/**
 * Base configuration for rate limiters
 */
const baseConfig: Partial<Options> = {
    // Use req.ip for IP identification
    keyGenerator: (req: Request): string => {
        return req.ip || req.socket.remoteAddress || '127.0.0.1';
    },
    // Standard headers (RFC 6585)
    standardHeaders: true,
    // Legacy X-RateLimit headers
    legacyHeaders: false,
    // Skip successful requests in the count (optional)
    skipSuccessfulRequests: false,
    // Disable validation to prevent IPv6 crash and trust proxy errors
    validate: {
        xForwardedForHeader: false,
        trustProxy: false,
        ip: false,
    },
};

/**
 * Custom handler for rate limit exceeded
 */
const createHandler = (message: string) => {
    return (_req: Request, res: Response): void => {
        res.status(429).json({
            success: false,
            message,
            retryAfter: res.get('Retry-After') || 'Too many requests, please try again later.',
        });
    };
};

// =====================================
// RATE LIMITERS
// =====================================

/**
 * General API rate limiter
 * 
 * Apply to all routes: app.use(generalLimiter)
 * 
 * Settings:
 * - 100 requests per 15 minutes per IP
 * - Suitable for general API usage
 */
export const generalLimiter = rateLimit({
    ...baseConfig,
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per windowMs
    message: {
        success: false,
        message: 'Too many requests from this IP. Please try again after 15 minutes.',
    },
    handler: createHandler(
        'Too many requests from this IP. Please try again after 15 minutes.'
    ),
});

/**
 * Authentication routes rate limiter
 * 
 * Apply to login/signup routes: app.use('/api/auth', authLimiter)
 * 
 * Settings:
 * - 5 requests per 15 minutes per IP
 * - Prevents brute force attacks on authentication
 */
export const authLimiter = rateLimit({
    ...baseConfig,
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 5 : 100, // 100 in dev, 5 in production
    message: {
        success: false,
        message: 'Too many login attempts. Please try again after 15 minutes.',
    },
    handler: createHandler(
        'Too many login attempts from this IP. Please try again after 15 minutes.'
    ),
    // Skip failed requests after a certain count
    skipFailedRequests: false,
});

/**
 * Password reset rate limiter
 * 
 * Apply to password reset routes
 * 
 * Settings:
 * - 3 requests per hour per IP
 * - Prevents abuse of password reset functionality
 */
export const passwordResetLimiter = rateLimit({
    ...baseConfig,
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // 3 requests per hour
    message: {
        success: false,
        message: 'Too many password reset requests. Please try again after an hour.',
    },
    handler: createHandler(
        'Too many password reset requests from this IP. Please try again after an hour.'
    ),
});

/**
 * File upload rate limiter
 * 
 * Apply to file upload routes
 * 
 * Settings:
 * - 10 uploads per 15 minutes per IP
 * - Prevents storage abuse
 */
export const uploadLimiter = rateLimit({
    ...baseConfig,
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 uploads per windowMs
    message: {
        success: false,
        message: 'Too many file uploads. Please try again after 15 minutes.',
    },
    handler: createHandler(
        'Too many file uploads from this IP. Please try again after 15 minutes.'
    ),
});

/**
 * Strict rate limiter for sensitive operations
 * 
 * Apply to delete operations, bulk actions, etc.
 * 
 * Settings:
 * - 10 requests per hour per IP
 */
export const strictLimiter = rateLimit({
    ...baseConfig,
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 requests per hour
    message: {
        success: false,
        message: 'Too many sensitive operations. Please try again later.',
    },
    handler: createHandler(
        'Too many sensitive operations from this IP. Please try again later.'
    ),
});

// =====================================
// DYNAMIC RATE LIMITER
// =====================================

/**
 * Create a custom rate limiter with specific settings
 * 
 * @param windowMs - Time window in milliseconds
 * @param maxRequests - Maximum requests allowed in window
 * @param errorMessage - Custom error message
 * 
 * @example
 * const customLimiter = createRateLimiter(10 * 60 * 1000, 20, 'Custom limit exceeded');
 * router.use('/my-route', customLimiter);
 */
export const createRateLimiter = (
    windowMs: number,
    maxRequests: number,
    errorMessage: string = 'Too many requests. Please try again later.'
) => {
    return rateLimit({
        ...baseConfig,
        windowMs,
        max: maxRequests,
        message: {
            success: false,
            message: errorMessage,
        },
        handler: createHandler(errorMessage),
    });
};

export default {
    generalLimiter,
    authLimiter,
    passwordResetLimiter,
    uploadLimiter,
    strictLimiter,
    createRateLimiter,
};
