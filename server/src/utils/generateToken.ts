/**
 * JWT Token Generator
 * 
 * Utility for generating and managing JWT tokens
 */

import jwt from 'jsonwebtoken';

// =====================================
// INTERFACES
// =====================================

interface TokenPayload {
    id: string;
    email?: string;
    role?: string;
}

interface TokenOptions {
    expiresIn?: string | number;
}

// =====================================
// TOKEN FUNCTIONS
// =====================================

/**
 * Generate JWT access token
 * 
 * @param userId - User's MongoDB ObjectId
 * @param options - Optional token configuration
 * @returns Signed JWT token
 * 
 * @example
 * const token = generateToken(user._id);
 * // Returns: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 */
export const generateToken = (
    userId: string,
    options: TokenOptions = {}
): string => {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error('JWT_SECRET is not defined in environment variables');
    }

    const payload: TokenPayload = {
        id: userId,
    };

    const defaultExpiry = process.env.JWT_EXPIRE || '7d';

    return jwt.sign(payload, secret, {
        expiresIn: options.expiresIn || defaultExpiry,
    });
};

/**
 * Generate JWT token with extended payload
 * 
 * @param payload - Custom payload data
 * @param options - Optional token configuration
 * @returns Signed JWT token
 */
export const generateTokenWithPayload = (
    payload: TokenPayload,
    options: TokenOptions = {}
): string => {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error('JWT_SECRET is not defined in environment variables');
    }

    const defaultExpiry = process.env.JWT_EXPIRE || '7d';

    return jwt.sign(payload, secret, {
        expiresIn: options.expiresIn || defaultExpiry,
    });
};

/**
 * Verify and decode JWT token
 * 
 * @param token - JWT token to verify
 * @returns Decoded payload or null if invalid
 */
export const verifyToken = (token: string): TokenPayload | null => {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error('JWT_SECRET is not defined in environment variables');
    }

    try {
        return jwt.verify(token, secret) as TokenPayload;
    } catch {
        return null;
    }
};

/**
 * Decode token without verification (for expired tokens)
 * 
 * @param token - JWT token to decode
 * @returns Decoded payload or null
 */
export const decodeToken = (token: string): TokenPayload | null => {
    try {
        return jwt.decode(token) as TokenPayload;
    } catch {
        return null;
    }
};

export default {
    generateToken,
    generateTokenWithPayload,
    verifyToken,
    decodeToken,
};
