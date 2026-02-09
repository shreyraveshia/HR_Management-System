/**
 * Validation Middleware
 * 
 * Request validation using express-validator with:
 * - Body, param, and query validation
 * - Reusable validation chains
 * - Consistent error formatting
 */

import { Request, Response, NextFunction } from 'express';
import { body, param, query, validationResult, ValidationChain } from 'express-validator';

// =====================================
// VALIDATION ERROR HANDLER
// =====================================

/**
 * Process validation results and return errors if any
 * 
 * Use after validation chains to check and return errors
 */
export const validate = (validations: ValidationChain[]) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        // Run all validations
        await Promise.all(validations.map((validation) => validation.run(req)));

        // Check for errors
        const errors = validationResult(req);

        if (errors.isEmpty()) {
            return next();
        }

        // Format errors
        const formattedErrors: Record<string, string> = {};
        errors.array().forEach((error) => {
            if ('path' in error) {
                formattedErrors[error.path] = error.msg;
            }
        });

        res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: formattedErrors,
        });
    };
};

// =====================================
// AUTH VALIDATORS
// =====================================

/**
 * Validate signup request
 */
export const validateSignup = [
    body('employeeId')
        .optional()
        .trim()
        .matches(/^EMP\d{3,}$/)
        .withMessage('Employee ID must be in format EMP followed by 3+ digits'),

    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),

    body('password')
        .notEmpty()
        .withMessage('Password is required')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase, one lowercase, and one number'),

    body('personalDetails.firstName')
        .trim()
        .notEmpty()
        .withMessage('First name is required')
        .isLength({ max: 50 })
        .withMessage('First name cannot exceed 50 characters'),

    body('personalDetails.lastName')
        .trim()
        .notEmpty()
        .withMessage('Last name is required')
        .isLength({ max: 50 })
        .withMessage('Last name cannot exceed 50 characters'),

    body('role')
        .optional()
        .isIn(['employee', 'hr', 'admin'])
        .withMessage('Role must be employee, hr, or admin'),

    body('jobDetails.department')
        .trim()
        .notEmpty()
        .withMessage('Department is required')
        .isIn([
            'Engineering', 'HR', 'Sales', 'Marketing', 'Finance',
            'Operations', 'Design', 'Product', 'Support', 'Legal', 'Admin', 'Other',
        ])
        .withMessage('Invalid department'),

    body('jobDetails.designation')
        .trim()
        .notEmpty()
        .withMessage('Designation is required'),

    body('jobDetails.employmentType')
        .optional()
        .isIn(['full-time', 'part-time', 'contract', 'intern'])
        .withMessage('Invalid employment type'),

    body('jobDetails.shift')
        .optional()
        .isIn(['morning', 'evening', 'night', 'flexible'])
        .withMessage('Invalid shift'),
];

/**
 * Validate login request
 */
export const validateLogin = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),

    body('password')
        .notEmpty()
        .withMessage('Password is required'),
];

/**
 * Validate password reset request
 */
export const validateForgotPassword = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
];

/**
 * Validate password reset
 */
export const validateResetPassword = [
    param('token')
        .notEmpty()
        .withMessage('Reset token is required'),

    body('password')
        .notEmpty()
        .withMessage('Password is required')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase, one lowercase, and one number'),
];

// =====================================
// LEAVE VALIDATORS
// =====================================

/**
 * Validate leave request
 */
export const validateLeaveRequest = [
    body('leaveType')
        .notEmpty()
        .withMessage('Leave type is required')
        .isIn(['paid', 'sick', 'casual', 'unpaid'])
        .withMessage('Leave type must be paid, sick, casual, or unpaid'),

    body('startDate')
        .notEmpty()
        .withMessage('Start date is required')
        .isISO8601()
        .withMessage('Start date must be a valid date'),

    body('endDate')
        .notEmpty()
        .withMessage('End date is required')
        .isISO8601()
        .withMessage('End date must be a valid date')
        .custom((value, { req }) => {
            if (new Date(value) < new Date(req.body.startDate)) {
                throw new Error('End date must be after or equal to start date');
            }
            return true;
        }),

    body('reason')
        .trim()
        .notEmpty()
        .withMessage('Reason is required')
        .isLength({ min: 10, max: 500 })
        .withMessage('Reason must be between 10 and 500 characters'),
];

/**
 * Validate leave status update (approve/reject)
 */
export const validateLeaveStatus = [
    param('id')
        .notEmpty()
        .withMessage('Leave ID is required')
        .isMongoId()
        .withMessage('Invalid leave ID'),

    body('status')
        .notEmpty()
        .withMessage('Status is required')
        .isIn(['approved', 'rejected'])
        .withMessage('Status must be approved or rejected'),

    body('adminComments')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Comments cannot exceed 500 characters'),
];

// =====================================
// ATTENDANCE VALIDATORS
// =====================================

/**
 * Validate attendance record
 */
export const validateAttendance = [
    body('date')
        .optional()
        .isISO8601()
        .withMessage('Date must be a valid date'),

    body('status')
        .optional()
        .isIn(['present', 'absent', 'half-day', 'leave', 'holiday'])
        .withMessage('Invalid attendance status'),

    body('remarks')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Remarks cannot exceed 500 characters'),
];

/**
 * Validate check-in/check-out
 */
export const validateCheckIn = [
    body('location')
        .optional()
        .isObject()
        .withMessage('Location must be an object'),

    body('location.latitude')
        .optional()
        .isFloat({ min: -90, max: 90 })
        .withMessage('Invalid latitude'),

    body('location.longitude')
        .optional()
        .isFloat({ min: -180, max: 180 })
        .withMessage('Invalid longitude'),
];

// =====================================
// SALARY VALIDATORS
// =====================================

/**
 * Validate salary record
 */
export const validateSalary = [
    body('userId')
        .notEmpty()
        .withMessage('User ID is required')
        .isMongoId()
        .withMessage('Invalid user ID'),

    body('month')
        .notEmpty()
        .withMessage('Month is required')
        .isInt({ min: 1, max: 12 })
        .withMessage('Month must be between 1 and 12'),

    body('year')
        .notEmpty()
        .withMessage('Year is required')
        .isInt({ min: 2000, max: 2100 })
        .withMessage('Invalid year'),

    body('components.basicSalary')
        .notEmpty()
        .withMessage('Basic salary is required')
        .isFloat({ min: 0 })
        .withMessage('Basic salary must be a positive number'),

    body('components.houseRentAllowance')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('HRA must be a positive number'),

    body('components.medicalAllowance')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Medical allowance must be a positive number'),

    body('components.transportAllowance')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Transport allowance must be a positive number'),
];

// =====================================
// EMPLOYEE VALIDATORS
// =====================================

/**
 * Validate employee update
 */
export const validateEmployeeUpdate = [
    param('id')
        .notEmpty()
        .withMessage('Employee ID is required')
        .isMongoId()
        .withMessage('Invalid employee ID'),

    body('personalDetails.firstName')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('First name cannot exceed 50 characters'),

    body('personalDetails.lastName')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('Last name cannot exceed 50 characters'),

    body('personalDetails.phone')
        .optional()
        .matches(/^\d{10}$/)
        .withMessage('Phone must be 10 digits'),

    body('personalDetails.address.pincode')
        .optional()
        .matches(/^\d{6}$/)
        .withMessage('Pincode must be 6 digits'),
];

// =====================================
// QUERY VALIDATORS
// =====================================

/**
 * Validate pagination query params
 */
export const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),

    query('limit')
        .optional()
        .isInt({ min: 1, max: 1000 })
        .withMessage('Limit must be between 1 and 1000'),

    query('sortBy')
        .optional()
        .isString()
        .withMessage('SortBy must be a string'),

    query('order')
        .optional()
        .isIn(['asc', 'desc'])
        .withMessage('Order must be asc or desc'),
];

/**
 * Validate date range query
 */
export const validateDateRange = [
    query('startDate')
        .optional()
        .isISO8601()
        .withMessage('Start date must be a valid date'),

    query('endDate')
        .optional()
        .isISO8601()
        .withMessage('End date must be a valid date'),
];

/**
 * Validate MongoDB ObjectId param
 */
export const validateObjectId = [
    param('id')
        .notEmpty()
        .withMessage('ID is required')
        .isMongoId()
        .withMessage('Invalid ID format'),
];

export default {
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
};
