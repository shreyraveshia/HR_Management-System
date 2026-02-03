/**
 * Leave Routes
 * 
 * Routes for leave management
 */

import { Router, RequestHandler } from 'express';
import {
    applyLeave,
    getMyLeaves,
    getLeaveById,
    cancelLeave,
    uploadLeaveAttachment,
    getAllLeaves,
    approveLeave,
    rejectLeave,
    getLeaveStats,
    getLeaveCalendar,
} from '../controllers/leave.controller';
import { isAuthenticated, authorizeRoles } from '../middlewares/auth.middleware';
import { uploadLeaveAttachment as uploadLeaveFile } from '../middlewares/upload.middleware';
import { validate, validateLeaveRequest, validateObjectId } from '../middlewares/validate.middleware';

const router = Router();

// Apply authentication to all routes
router.use(isAuthenticated);

// =====================================
// EMPLOYEE ROUTES
// =====================================

/**
 * @route   POST /api/leaves
 * @desc    Apply for leave
 * @access  Private
 */
router.post('/', validate(validateLeaveRequest), applyLeave);

/**
 * @route   GET /api/leaves/my-leaves
 * @desc    Get current user's leave requests
 * @access  Private
 */
router.get('/my-leaves', getMyLeaves);

// =====================================
// ADMIN/HR ROUTES (must be before :id routes)
// =====================================

/**
 * @route   GET /api/leaves/all
 * @desc    Get all leave requests (paginated)
 * @access  Private (Admin/HR)
 */
router.get('/all', authorizeRoles('admin', 'hr'), getAllLeaves);

/**
 * @route   GET /api/leaves/stats
 * @desc    Get leave statistics
 * @access  Private (Admin/HR)
 */
router.get('/stats', authorizeRoles('admin', 'hr'), getLeaveStats);

/**
 * @route   GET /api/leaves/calendar
 * @desc    Get leave calendar view
 * @access  Private (Admin/HR)
 */
router.get('/calendar', authorizeRoles('admin', 'hr'), getLeaveCalendar);

// =====================================
// PARAMETERIZED ROUTES
// =====================================

/**
 * @route   GET /api/leaves/:id
 * @desc    Get leave by ID
 * @access  Private (own or Admin/HR)
 */
router.get('/:id', validate(validateObjectId), getLeaveById as unknown as RequestHandler);

/**
 * @route   DELETE /api/leaves/:id
 * @desc    Cancel leave request
 * @access  Private (own pending only)
 */
router.delete('/:id', validate(validateObjectId), cancelLeave as unknown as RequestHandler);

/**
 * @route   POST /api/leaves/:id/attachment
 * @desc    Upload leave attachment
 * @access  Private (own or Admin/HR)
 */
router.post(
    '/:id/attachment',
    validate(validateObjectId),
    uploadLeaveFile,
    uploadLeaveAttachment as unknown as RequestHandler
);

/**
 * @route   PUT /api/leaves/:id/approve
 * @desc    Approve leave request
 * @access  Private (Admin/HR)
 */
router.put(
    '/:id/approve',
    authorizeRoles('admin', 'hr'),
    validate(validateObjectId),
    approveLeave as unknown as RequestHandler
);

/**
 * @route   PUT /api/leaves/:id/reject
 * @desc    Reject leave request
 * @access  Private (Admin/HR)
 */
router.put(
    '/:id/reject',
    authorizeRoles('admin', 'hr'),
    validate(validateObjectId),
    rejectLeave as unknown as RequestHandler
);

export default router;
