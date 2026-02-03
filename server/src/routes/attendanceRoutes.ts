/**
 * Attendance Routes
 * 
 * Routes for attendance management
 */

import { Router } from 'express';
import {
    checkIn,
    checkOut,
    getTodayStatus,
    getMyAttendance,
    getAllAttendance,
    getAttendanceByEmployee,
    markAttendance,
    updateAttendance,
    deleteAttendance,
    getAttendanceStats,
    exportAttendance,
} from '../controllers/attendance.controller';
import { isAuthenticated, authorizeRoles } from '../middlewares/auth.middleware';
import { validate, validateAttendance, validateCheckIn, validateObjectId, validateDateRange } from '../middlewares/validate.middleware';

const router = Router();

// Apply authentication to all routes
router.use(isAuthenticated);

// =====================================
// EMPLOYEE ROUTES
// =====================================

/**
 * @desc    Get today's attendance status
 * @route   GET /api/attendance/today
 * @access  Private
 */
router.get('/today', getTodayStatus);

/**
 * @route   POST /api/attendance/check-in
 * @desc    Check in for the day
 * @access  Private
 */
router.post('/check-in', validate(validateCheckIn), checkIn);

/**
 * @route   POST /api/attendance/check-out
 * @desc    Check out for the day
 * @access  Private
 */
router.post('/check-out', checkOut);

/**
 * @route   GET /api/attendance/my-attendance
 * @desc    Get current user's attendance records
 * @access  Private
 */
router.get('/my-attendance', validate(validateDateRange), getMyAttendance);

// =====================================
// ADMIN/HR ROUTES
// =====================================

/**
 * @route   GET /api/attendance/all
 * @desc    Get all attendance records (paginated)
 * @access  Private (Admin/HR)
 */
router.get('/all', authorizeRoles('admin', 'hr'), validate(validateDateRange), getAllAttendance);

/**
 * @route   GET /api/attendance/stats
 * @desc    Get attendance statistics
 * @access  Private (Admin/HR)
 */
router.get('/stats', authorizeRoles('admin', 'hr'), getAttendanceStats);

/**
 * @route   GET /api/attendance/export
 * @desc    Export attendance data
 * @access  Private (Admin/HR)
 */
router.get('/export', authorizeRoles('admin', 'hr'), validate(validateDateRange), exportAttendance);

/**
 * @route   GET /api/attendance/employee/:id
 * @desc    Get attendance for specific employee
 * @access  Private (Admin/HR)
 */
router.get(
    '/employee/:id',
    authorizeRoles('admin', 'hr'),
    validate([...validateObjectId, ...validateDateRange]),
    getAttendanceByEmployee as unknown as import('express').RequestHandler
);

/**
 * @route   POST /api/attendance/mark
 * @desc    Mark attendance manually
 * @access  Private (Admin/HR)
 */
router.post('/mark', authorizeRoles('admin', 'hr'), validate(validateAttendance), markAttendance);

/**
 * @route   PUT /api/attendance/:id
 * @desc    Update attendance record
 * @access  Private (Admin/HR)
 */
router.put('/:id', authorizeRoles('admin', 'hr'), validate(validateObjectId), updateAttendance);

/**
 * @route   DELETE /api/attendance/:id
 * @desc    Delete attendance record
 * @access  Private (Admin only)
 */
router.delete('/:id', authorizeRoles('admin'), validate(validateObjectId), deleteAttendance);

export default router;
