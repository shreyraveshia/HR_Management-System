/**
 * User Routes
 * 
 * Routes for user management (Admin/HR and self operations)
 */

import { Router } from 'express';
import {
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    uploadUserProfilePicture,
    uploadUserDocuments,
    getEmployeesByDepartment,
    getUserStats,
    updateLeaveBalance,
    deleteUserDocument,
} from '../controllers/user.controller';
import { isAuthenticated, authorizeRoles } from '../middlewares/auth.middleware';
import { uploadProfilePicture, uploadUserDocumentsMiddleware } from '../middlewares/upload.middleware';
import { validate, validateObjectId, validatePagination, validateEmployeeUpdate } from '../middlewares/validate.middleware';

const router = Router();

// Apply authentication to all routes
router.use(isAuthenticated);

// =====================================
// ADMIN/HR ROUTES
// =====================================

/**
 * @route   GET /api/users
 * @desc    Get all users with pagination and filters
 * @access  Private (Admin/HR)
 */
router.get(
    '/',
    authorizeRoles('admin', 'hr'),
    validate(validatePagination),
    getAllUsers
);

/**
 * @route   GET /api/users/department/:department
 * @desc    Get employees by department
 * @access  Private
 */
router.get('/department/:department', getEmployeesByDepartment);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user details
 * @access  Private (Admin/HR)
 */
router.put(
    '/:id',
    authorizeRoles('admin', 'hr'),
    validate([...validateObjectId, ...validateEmployeeUpdate]),
    updateUser
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user (soft delete)
 * @access  Private (Admin only)
 */
router.delete(
    '/:id',
    authorizeRoles('admin'),
    validate(validateObjectId),
    deleteUser
);

/**
 * @route   PUT /api/users/:id/leave-balance
 * @desc    Update user's leave balance
 * @access  Private (Admin/HR)
 */
router.put(
    '/:id/leave-balance',
    authorizeRoles('admin', 'hr'),
    validate(validateObjectId),
    updateLeaveBalance
);

// =====================================
// USER ROUTES (Self + Admin access)
// =====================================

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 * @access  Private (self or Admin/HR)
 */
router.get('/:id', validate(validateObjectId), getUserById);

/**
 * @route   GET /api/users/:id/stats
 * @desc    Get user statistics
 * @access  Private (self or Admin/HR)
 */
router.get('/:id/stats', validate(validateObjectId), getUserStats);

/**
 * @route   POST /api/users/:id/profile-picture
 * @desc    Upload profile picture
 * @access  Private (self or Admin)
 */
router.post(
    '/:id/profile-picture',
    validate(validateObjectId),
    uploadProfilePicture,
    uploadUserProfilePicture
);

router.route('/:id/documents')
    .post(
        validate(validateObjectId),
        uploadUserDocumentsMiddleware,
        uploadUserDocuments
    )
    .delete(
        validate(validateObjectId),
        deleteUserDocument
    );

export default router;
