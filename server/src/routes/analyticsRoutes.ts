/**
 * Analytics Routes
 * 
 * Routes for dashboard analytics and reporting
 */

import { Router } from 'express';
import {
    getDashboardStats,
    getAttendanceTrends,
    getSalaryDistribution,
    getLeaveStats
} from '../controllers/analytics.controller';
import { isAuthenticated, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication and admin/HR role
router.use(isAuthenticated, authorizeRoles('admin', 'hr'));

/**
 * @route   GET /api/analytics/dashboard
 * @desc    Get dashboard statistics (Headcount, Attendance, Leaves)
 * @access  Private (Admin/HR)
 */
router.get('/dashboard', getDashboardStats);

/**
 * @route   GET /api/analytics/attendance-trends
 * @desc    Get monthly attendance percentage trends
 * @access  Private (Admin/HR)
 */
router.get('/attendance-trends', getAttendanceTrends);

/**
 * @route   GET /api/analytics/salary-distribution
 * @desc    Get payroll cost distribution by department
 * @access  Private (Admin/HR)
 */
router.get('/salary-distribution', getSalaryDistribution);

/**
 * @route   GET /api/analytics/leave-stats
 * @desc    Get leave utilization statistics
 * @access  Private (Admin/HR)
 */
router.get('/leave-stats', getLeaveStats);

export default router;
