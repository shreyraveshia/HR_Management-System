/**
 * Middlewares Index
 * 
 * Export all middlewares from a single entry point
 */

// Authentication
export {
    isAuthenticated,
    authorizeRoles,
    optionalAuth,
    isVerified,
    type AuthRequest,
} from './auth.middleware';

// Error handling
export {
    AppError,
    notFound,
    errorHandler,
    asyncHandler,
} from './errorMiddleware';

// Validation
export {
    validate,
    validateSignup,
    validateLogin,
    validateForgotPassword,
    validateResetPassword,
    validateLeaveRequest,
    validateLeaveStatus,
    validateAttendance,
    validateCheckIn,
    validateSalary,
    validateEmployeeUpdate,
    validatePagination,
    validateDateRange,
    validateObjectId,
} from './validate.middleware';

// File uploads
export {
    uploadProfilePicture,
    uploadDocuments,
    uploadLeaveAttachment,
    uploadLeaveAttachments,
    uploadResume,
    createUpload,
    getMulterErrorMessage,
    fileToDataUri,
    getFileExtension,
} from './upload.middleware';

// Rate limiting
export {
    generalLimiter,
    authLimiter,
    passwordResetLimiter,
    uploadLimiter,
    strictLimiter,
    createRateLimiter,
} from './rateLimiter.middleware';

// Logging
export {
    logger,
    morganMiddleware,
    requestLogger,
} from './logger.middleware';
