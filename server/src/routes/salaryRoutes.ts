/**
 * Salary Routes
 * 
 * Routes for payroll/salary management
 */

import { Router, RequestHandler } from 'express';
import {
    getMySalary,
    getSalarySlip,
    generateSalarySlipPDF,
    getAllSalaries,
    createSalary,
    updateSalary,
    deleteSalary,
    markAsPaid,
    getSalaryStats,
    exportSalaries,
    getUserYearlySalary,
} from '../controllers/salary.controller';
import { isAuthenticated, authorizeRoles } from '../middlewares/auth.middleware';
import { validate, validateObjectId, validateSalary } from '../middlewares/validate.middleware';

const router = Router();

// Apply authentication to all routes
router.use(isAuthenticated);

// =====================================
// EMPLOYEE ROUTES
// =====================================

/**
 * @route   GET /api/salary/my-salary
 * @desc    Get current user's salary
 * @access  Private
 */
router.get('/my-salary', getMySalary);

// =====================================
// ADMIN/HR ROUTES (before parameterized routes)
// =====================================

/**
 * @route   GET /api/salary/all
 * @desc    Get all salary records (paginated)
 * @access  Private (Admin/HR)
 */
router.get('/all', authorizeRoles('admin', 'hr'), getAllSalaries);

/**
 * @route   GET /api/salary/stats
 * @desc    Get salary statistics
 * @access  Private (Admin/HR)
 */
router.get('/stats', authorizeRoles('admin', 'hr'), getSalaryStats);

/**
 * @route   GET /api/salary/export
 * @desc    Export salary data
 * @access  Private (Admin/HR)
 */
router.get('/export', authorizeRoles('admin', 'hr'), exportSalaries);

/**
 * @route   POST /api/salary
 * @desc    Create salary record
 * @access  Private (Admin/HR)
 */
router.post('/', authorizeRoles('admin', 'hr'), validate(validateSalary), createSalary);

/**
 * @route   GET /api/salary/user/:id/yearly
 * @desc    Get user's yearly salary breakdown
 * @access  Private (Admin/HR)
 */
router.get(
    '/user/:id/yearly',
    validate(validateObjectId),
    getUserYearlySalary as unknown as RequestHandler
);

// =====================================
// PARAMETERIZED ROUTES
// =====================================

/**
 * @route   GET /api/salary/:id/slip
 * @desc    Get salary slip
 * @access  Private (own or Admin/HR)
 */
router.get('/:id/slip', validate(validateObjectId), getSalarySlip as unknown as RequestHandler);

/**
 * @route   GET /api/salary/:id/slip/pdf
 * @desc    Generate salary slip PDF
 * @access  Private (own or Admin/HR)
 */
router.get('/:id/slip/pdf', validate(validateObjectId), generateSalarySlipPDF as unknown as RequestHandler);

/**
 * @route   PUT /api/salary/:id
 * @desc    Update salary record
 * @access  Private (Admin/HR)
 */
router.put(
    '/:id',
    authorizeRoles('admin', 'hr'),
    validate(validateObjectId),
    updateSalary as unknown as RequestHandler
);

/**
 * @route   DELETE /api/salary/:id
 * @desc    Delete salary record
 * @access  Private (Admin only)
 */
router.delete(
    '/:id',
    authorizeRoles('admin'),
    validate(validateObjectId),
    deleteSalary as unknown as RequestHandler
);

/**
 * @route   PUT /api/salary/:id/pay
 * @desc    Mark salary as paid
 * @access  Private (Admin/HR)
 */
router.put(
    '/:id/pay',
    authorizeRoles('admin', 'hr'),
    validate(validateObjectId),
    markAsPaid as unknown as RequestHandler
);

export default router;
