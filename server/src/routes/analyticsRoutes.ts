/**
 * Analytics Routes
 * 
 * Routes for dashboard analytics and reporting
 */

import { Router } from 'express';
import {
    getDashboardStats,
    getAttendanceTrends,
    getLeaveSummary,
    getDepartmentStats,
    getEmployeeGrowth,
    getPayrollInsights,
    getAttendanceHeatmap,
    getTopPerformers,
    exportAnalyticsReport,
} from '../controllers/analytics.controller';
import { isAuthenticated, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication and admin/HR role
router.use(isAuthenticated, authorizeRoles('admin', 'hr'));

/**
 * @route   GET /api/analytics/dashboard
 * @desc    Get dashboard statistics
 * @access  Private (Admin/HR)
 */
router.get('/dashboard', getDashboardStats);

/**
 * @route   GET /api/analytics/attendance-trends
 * @desc    Get attendance trends for charts
 * @access  Private (Admin/HR)
 */
router.get('/attendance-trends', getAttendanceTrends);

/**
 * @route   GET /api/analytics/leave-summary
 * @desc    Get leave summary statistics
 * @access  Private (Admin/HR)
 */
router.get('/leave-summary', getLeaveSummary);

/**
 * @route   GET /api/analytics/department-stats
 * @desc    Get department-wise statistics
 * @access  Private (Admin/HR)
 */
router.get('/department-stats', getDepartmentStats);

/**
 * @route   GET /api/analytics/employee-growth
 * @desc    Get employee growth trends
 * @access  Private (Admin/HR)
 */
router.get('/employee-growth', getEmployeeGrowth);

/**
 * @route   GET /api/analytics/payroll-insights
 * @desc    Get payroll insights and statistics
 * @access  Private (Admin/HR)
 */
router.get('/payroll-insights', getPayrollInsights);

/**
 * @route   GET /api/analytics/attendance-heatmap
 * @desc    Get attendance heatmap data
 * @access  Private (Admin/HR)
 */
router.get('/attendance-heatmap', getAttendanceHeatmap);

/**
 * @route   GET /api/analytics/top-performers
 * @desc    Get top performing employees
 * @access  Private (Admin/HR)
 */
router.get('/top-performers', getTopPerformers);

/**
 * @route   GET /api/analytics/export
 * @desc    Export analytics report
 * @access  Private (Admin/HR)
 */
router.get('/export', exportAnalyticsReport);

export default router;
