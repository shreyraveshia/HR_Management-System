/**
 * Error Handling Middleware
 * 
 * Centralized error handling with:
 * - Custom AppError class
 * - Mongoose error handling
 * - JWT error handling
 * - Multer error handling
 * - Consistent error response format
 */

import { Request, Response, NextFunction } from 'express';
import { Error as MongooseError } from 'mongoose';

// =====================================
// CUSTOM ERROR CLASS
// =====================================

/**
 * Custom application error class
 * 
 * @example
 * throw new AppError('User not found', 404);
 */
export class AppError extends Error {
    statusCode: number;
    status: string;
    isOperational: boolean;
    errors?: Record<string, string>;

    constructor(message: string, statusCode: number, errors?: Record<string, string>) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true;
        this.errors = errors;

        Error.captureStackTrace(this, this.constructor);
    }
}

// =====================================
// ERROR RESPONSE INTERFACE
// =====================================

interface ErrorResponse {
    success: false;
    message: string;
    errors?: Record<string, string> | string[];
    stack?: string;
}

// =====================================
// SPECIFIC ERROR HANDLERS
// =====================================

/**
 * Handle Mongoose validation errors
 */
const handleValidationError = (
    err: MongooseError.ValidationError
): AppError => {
    const errors: Record<string, string> = {};

    Object.keys(err.errors).forEach((key) => {
        errors[key] = err.errors[key].message;
    });

    const message = 'Validation failed. Please check your input.';
    return new AppError(message, 400, errors);
};

/**
 * Handle Mongoose duplicate key error (E11000)
 */
const handleDuplicateKeyError = (err: {
    keyValue?: Record<string, unknown>;
}): AppError => {
    const field = err.keyValue ? Object.keys(err.keyValue)[0] : 'field';
    const value = err.keyValue ? Object.values(err.keyValue)[0] : 'value';
    const message = `Duplicate value for ${field}: "${value}". Please use a different value.`;
    return new AppError(message, 400);
};

/**
 * Handle Mongoose cast error (invalid ObjectId)
 */
const handleCastError = (err: MongooseError.CastError): AppError => {
    const message = `Invalid ${err.path}: ${err.value}`;
    return new AppError(message, 400);
};

/**
 * Handle JWT errors
 */
const handleJWTError = (): AppError => {
    return new AppError('Invalid token. Please login again.', 401);
};

/**
 * Handle JWT expired error
 */
const handleJWTExpiredError = (): AppError => {
    return new AppError('Your session has expired. Please login again.', 401);
};

/**
 * Handle Multer errors
 */
const handleMulterError = (err: { code: string; field?: string }): AppError => {
    let message = 'File upload error';

    switch (err.code) {
        case 'LIMIT_FILE_SIZE':
            message = 'File size too large. Maximum allowed size is 5MB.';
            break;
        case 'LIMIT_FILE_COUNT':
            message = 'Too many files. Maximum allowed is 5 files.';
            break;
        case 'LIMIT_UNEXPECTED_FILE':
            message = `Unexpected file field: ${err.field}`;
            break;
        case 'LIMIT_PART_COUNT':
            message = 'Too many parts in the request.';
            break;
        case 'LIMIT_FIELD_KEY':
            message = 'Field name too long.';
            break;
        case 'LIMIT_FIELD_VALUE':
            message = 'Field value too long.';
            break;
        case 'LIMIT_FIELD_COUNT':
            message = 'Too many fields.';
            break;
        default:
            message = 'An error occurred during file upload.';
    }

    return new AppError(message, 400);
};

// =====================================
// 404 NOT FOUND HANDLER
// =====================================

/**
 * Handle 404 - Route not found
 * 
 * Place this middleware after all route definitions
 */
export const notFound = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    const error = new AppError(
        `Cannot ${req.method} ${req.originalUrl} - Route not found`,
        404
    );
    next(error);
};

// =====================================
// GLOBAL ERROR HANDLER
// =====================================

/**
 * Global error handling middleware
 * 
 * Catches all errors and returns consistent error response
 * 
 * @description
 * - Handles AppError instances
 * - Handles Mongoose errors (validation, duplicate key, cast)
 * - Handles JWT errors
 * - Handles Multer errors
 * - Provides detailed errors in development, generic in production
 */
export const errorHandler = (
    err: Error | AppError,
    req: Request,
    res: Response,
    _next: NextFunction
): void => {
    // Default values
    let statusCode = 500;
    let message = 'Internal Server Error';
    let errors: Record<string, string> | undefined;

    // Log error in development
    if (process.env.NODE_ENV === 'development') {
        console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.error('❌ ERROR:', err.name);
        console.error('📝 MESSAGE:', err.message);
        console.error('📍 STACK:', err.stack);
        console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    }

    // Handle specific error types
    let error = err;

    // Mongoose Validation Error
    if (err.name === 'ValidationError') {
        error = handleValidationError(err as MongooseError.ValidationError);
    }

    // Mongoose Duplicate Key Error
    if ((err as { code?: number }).code === 11000) {
        error = handleDuplicateKeyError(err as { keyValue?: Record<string, unknown> });
    }

    // Mongoose Cast Error (Invalid ObjectId)
    if (err.name === 'CastError') {
        error = handleCastError(err as MongooseError.CastError);
    }

    // JWT Error
    if (err.name === 'JsonWebTokenError') {
        error = handleJWTError();
    }

    // JWT Expired Error
    if (err.name === 'TokenExpiredError') {
        error = handleJWTExpiredError();
    }

    // Multer Error
    if (err.name === 'MulterError') {
        error = handleMulterError(err as { code: string; field?: string });
    }

    // Set final values
    if (error instanceof AppError) {
        statusCode = error.statusCode;
        message = error.message;
        errors = error.errors;
    }

    // Build response
    const response: ErrorResponse = {
        success: false,
        message,
    };

    // Add errors object if exists
    if (errors) {
        response.errors = errors;
    }

    // Add stack trace in development
    if (process.env.NODE_ENV === 'development') {
        response.stack = err.stack;
    }

    res.status(statusCode).json(response);
};

// =====================================
// ASYNC HANDLER WRAPPER
// =====================================

/**
 * Wrapper for async route handlers to catch errors
 * 
 * @example
 * router.get('/users', asyncHandler(async (req, res) => {
 *   const users = await User.find();
 *   res.json(users);
 * }));
 */
export const asyncHandler = (
    fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

export default {
    AppError,
    notFound,
    errorHandler,
    asyncHandler,
};
