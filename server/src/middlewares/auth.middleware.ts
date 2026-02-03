/**
 * Authentication Middleware
 * 
 * JWT-based authentication with:
 * - Token verification from Authorization header
 * - User attachment to request
 * - Role-based access control
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User, { IUserDocument } from '../models/User.model';

// =====================================
// TYPES
// =====================================

/**
 * JWT Payload structure
 */
interface JwtPayload {
    id: string;
    email: string;
    role: string;
    iat: number;
    exp: number;
}

/**
 * Extended Request with user property
 */
export interface AuthRequest extends Request {
    user?: IUserDocument;
}

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

/**
 * Verify JWT token and attach user to request
 * 
 * Usage: router.get('/protected', isAuthenticated, handler)
 * 
 * @description
 * - Extracts token from Authorization header (Bearer token)
 * - Verifies token signature and expiration
 * - Fetches user from database and attaches to req.user
 * - Rejects if token is invalid, expired, or user not found
 */
export const isAuthenticated = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Get token from Authorization header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({
                success: false,
                message: 'Access denied. No token provided.',
            });
            return;
        }

        // Extract token (remove "Bearer " prefix)
        const token = authHeader.split(' ')[1];

        if (!token) {
            res.status(401).json({
                success: false,
                message: 'Access denied. Invalid token format.',
            });
            return;
        }

        // Verify token
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('JWT_SECRET is not defined in environment variables');
            res.status(500).json({
                success: false,
                message: 'Internal server configuration error.',
            });
            return;
        }

        try {
            // Decode and verify token
            const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
            // console.log(`[Auth Middleware] Token verified for user ID: ${decoded.id}`);

            // Find user in database
            const user = await User.findById(decoded.id).select('-password');

            if (!user) {
                console.warn(`[Auth Middleware] User not found for ID: ${decoded.id}`);
                res.status(401).json({
                    success: false,
                    message: 'User not found. Token may be invalid.',
                });
                return;
            }

            // Attach user to request
            req.user = user;
            next();
        } catch (jwtError) {
            // Handle specific JWT errors
            if (jwtError instanceof jwt.TokenExpiredError) {
                console.warn('[Auth Middleware] Token expired');
                res.status(401).json({
                    success: false,
                    message: 'Token has expired. Please login again.',
                });
                return;
            }

            if (jwtError instanceof jwt.JsonWebTokenError) {
                console.warn(`[Auth Middleware] Invalid token: ${jwtError.message}`);
                res.status(401).json({
                    success: false,
                    message: 'Invalid token. Please login again.',
                });
                return;
            }

            console.error('[Auth Middleware] JWT Error:', jwtError);
            throw jwtError;
        }
    } catch (error) {
        console.error('[Auth Middleware] Unexpected authentication error:', error);
        res.status(500).json({
            success: false,
            message: 'Authentication failed. Please try again.',
        });
    }
};

// =====================================
// AUTHORIZATION MIDDLEWARE
// =====================================

/**
 * Role-based access control middleware
 * 
 * Usage: router.delete('/user/:id', isAuthenticated, authorizeRoles('admin'), handler)
 * 
 * @param allowedRoles - Array of roles that can access the route
 * @returns Middleware function that checks user role
 * 
 * @example
 * // Allow only admins
 * router.use(authorizeRoles('admin'));
 * 
 * // Allow admins and HR
 * router.use(authorizeRoles('admin', 'hr'));
 */
export const authorizeRoles = (...allowedRoles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction): void => {
        // Check if user exists (should be set by isAuthenticated)
        if (!req.user) {
            res.status(401).json({
                success: false,
                message: 'Authentication required.',
            });
            return;
        }

        // Check if user's role is in allowed roles
        if (!allowedRoles.includes(req.user.role)) {
            res.status(403).json({
                success: false,
                message: `Access denied. This action requires one of these roles: ${allowedRoles.join(', ')}.`,
            });
            return;
        }

        next();
    };
};

// =====================================
// OPTIONAL AUTHENTICATION
// =====================================

/**
 * Optional authentication - attaches user if token exists, but doesn't block if not
 * 
 * Useful for routes that work for both authenticated and unauthenticated users
 * but provide additional data for authenticated users
 */
export const optionalAuth = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            // No token, continue without user
            return next();
        }

        const token = authHeader.split(' ')[1];
        const jwtSecret = process.env.JWT_SECRET;

        if (token && jwtSecret) {
            try {
                const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
                const user = await User.findById(decoded.id).select('-password');
                if (user) {
                    req.user = user;
                }
            } catch {
                // Token invalid, continue without user
            }
        }

        next();
    } catch (error) {
        next();
    }
};

// =====================================
// VERIFICATION CHECK
// =====================================

/**
 * Check if user's email is verified
 * 
 * Use after isAuthenticated to ensure only verified users can access
 */
export const isVerified = (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): void => {
    if (!req.user) {
        res.status(401).json({
            success: false,
            message: 'Authentication required.',
        });
        return;
    }

    if (!req.user.isVerified) {
        res.status(403).json({
            success: false,
            message: 'Please verify your email to access this resource.',
        });
        return;
    }

    next();
};

export default {
    isAuthenticated,
    authorizeRoles,
    optionalAuth,
    isVerified,
};
