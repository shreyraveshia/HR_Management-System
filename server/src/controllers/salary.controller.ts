/**
 * Salary Controller
 * 
 * Handles payroll/salary management:
 * - Salary records CRUD
 * - Payment processing
 * - Salary slips
 * - Statistics and reporting
 */

import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import Salary from '../models/Salary.model';
import User from '../models/User.model';
import Attendance from '../models/Attendance.model';
import Notification from '../models/Notification.model';
import { AuthRequest } from '../middlewares/auth.middleware';
import { logger } from '../middlewares/logger.middleware';
import { sendEmail, salaryProcessedTemplate, sendLeaveNotification } from '../utils/sendEmail';
import { generateSalarySlipPDF as generatePDF } from '../utils/pdfGenerator';
import { uploadDocument } from '../utils/cloudinary';
import {
    calculateGrossSalary,
    calculateNetSalary,
    calculateTotalDeductions,
    calculatePF,
    calculateProfessionalTax,
    calculateTDS,
    formatCurrency,
    getMonthName,
    generateSalarySlipData,
    generateSalarySlipHTML,
    SalaryComponents,
    SalaryDeductions,
} from '../utils/salaryHelpers';
import {
    getMonthDateRange,
    getWorkingDaysInMonth,
    formatDateString,
} from '../utils/dateHelpers';

// =====================================
// INTERFACES
// =====================================

interface IdParams {
    id: string;
}

interface UserIdParams {
    id: string;
}

interface SalaryQuery {
    month?: string;
    year?: string;
    department?: string;
    userId?: string;
    status?: string;
    page?: string;
    limit?: string;
    format?: string;
}

interface CreateSalaryBody {
    userId: string;
    month: number;
    year: number;
    components: SalaryComponents;
    deductions?: SalaryDeductions;
    attendanceDetails?: {
        workingDays: number;
        presentDays: number;
        leaveDays: number;
        unpaidLeaveDays: number;
    };
    remarks?: string;
}

interface UpdateSalaryBody {
    components?: SalaryComponents;
    deductions?: SalaryDeductions;
    paymentStatus?: 'pending' | 'processed' | 'paid';
    remarks?: string;
}

interface MarkAsPaidBody {
    paymentMethod: string;
    transactionId?: string;
}

// =====================================
// EMPLOYEE CONTROLLERS
// =====================================

/**
 * @desc    Get my salary
 * @route   GET /api/salary/my-salary
 * @access  Private
 */
export const getMySalary = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const userId = req.user?._id;
        const { month, year } = req.query as SalaryQuery;

        const targetMonth = month ? parseInt(month, 10) : new Date().getMonth() + 1;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();

        const salary = await Salary.findOne({
            userId,
            month: targetMonth,
            year: targetYear,
        });

        // Calculate YTD earnings
        const ytdSalaries = await Salary.find({
            userId,
            year: targetYear,
            paymentStatus: 'paid',
        });

        const ytdEarnings = ytdSalaries.reduce((total, s) => total + s.netSalary, 0);

        res.status(200).json({
            success: true,
            salary,
            ytdEarnings,
            month: getMonthName(targetMonth),
            year: targetYear,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get salary slip
 * @route   GET /api/salary/:id/slip
 * @access  Private
 */
export const getSalarySlip = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const requestingUser = req.user;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid salary ID',
            });
            return;
        }

        const salary = await Salary.findById(id).populate(
            'userId',
            'employeeId personalDetails jobDetails email'
        );

        if (!salary) {
            res.status(404).json({
                success: false,
                message: 'Salary record not found',
            });
            return;
        }

        // Check permission
        const isAdminOrHR = requestingUser?.role === 'admin' || requestingUser?.role === 'hr';
        const salaryUserId = (salary.userId as unknown as { _id: Types.ObjectId })._id;
        const isOwner = salaryUserId.toString() === requestingUser?._id.toString();

        if (!isAdminOrHR && !isOwner) {
            res.status(403).json({
                success: false,
                message: 'You can only view your own salary slips',
            });
            return;
        }

        // Generate salary slip data
        const user = salary.userId as unknown as {
            employeeId: string;
            personalDetails: { firstName: string; lastName: string };
            jobDetails: { designation: string; department: string; joiningDate: Date };
            email: string;
        };

        const slipData = generateSalarySlipData(
            {
                month: salary.month,
                year: salary.year,
                components: salary.components,
                deductions: salary.deductions,
                grossSalary: salary.grossSalary,
                netSalary: salary.netSalary,
                paymentStatus: salary.paymentStatus,
                paymentDate: salary.paymentDate,
                paymentMethod: salary.paymentMethod,
                transactionId: salary.transactionId,
                attendanceDetails: salary.attendanceDetails,
            },
            {
                firstName: user.personalDetails.firstName,
                lastName: user.personalDetails.lastName,
                employeeId: user.employeeId,
                designation: user.jobDetails.designation,
                department: user.jobDetails.department,
                email: user.email,
                joiningDate: user.jobDetails.joiningDate,
            }
        );

        res.status(200).json({
            success: true,
            salarySlip: slipData,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Generate salary slip PDF
 * @route   GET /api/salary/:id/slip/pdf
 * @access  Private
 */
export const generateSalarySlipPDF = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const requestingUser = req.user;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid salary ID',
            });
            return;
        }

        const salary = await Salary.findById(id).populate(
            'userId',
            'employeeId personalDetails jobDetails email'
        );

        if (!salary) {
            res.status(404).json({
                success: false,
                message: 'Salary record not found',
            });
            return;
        }

        // Check permission
        const isAdminOrHR = requestingUser?.role === 'admin' || requestingUser?.role === 'hr';
        const salaryUserId = (salary.userId as unknown as { _id: Types.ObjectId })._id;
        const isOwner = salaryUserId.toString() === requestingUser?._id.toString();

        if (!isAdminOrHR && !isOwner) {
            res.status(403).json({
                success: false,
                message: 'You can only view your own salary slips',
            });
            return;
        }

        // Generate salary slip data
        const user = salary.userId as unknown as {
            employeeId: string;
            personalDetails: { firstName: string; lastName: string };
            jobDetails: { designation: string; department: string; joiningDate: Date };
            email: string;
        };

        const slipData = generateSalarySlipData(
            {
                month: salary.month,
                year: salary.year,
                components: salary.components,
                deductions: salary.deductions,
                grossSalary: salary.grossSalary,
                netSalary: salary.netSalary,
                paymentStatus: salary.paymentStatus,
                paymentDate: salary.paymentDate,
                paymentMethod: salary.paymentMethod,
                transactionId: salary.transactionId,
                attendanceDetails: salary.attendanceDetails,
            },
            {
                firstName: user.personalDetails.firstName,
                lastName: user.personalDetails.lastName,
                employeeId: user.employeeId,
                designation: user.jobDetails.designation,
                department: user.jobDetails.department,
                email: user.email,
                joiningDate: user.jobDetails.joiningDate,
            }
        );

        // Generate actual PDF
        const pdfBuffer = await generatePDF(slipData);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename=salary-slip-${salary.month}-${salary.year}.pdf`
        );
        res.send(pdfBuffer);
    } catch (error) {
        next(error);
    }
};

// =====================================
// ADMIN/HR CONTROLLERS
// =====================================

/**
 * @desc    Get all salaries
 * @route   GET /api/salary/all
 * @access  Private (Admin/HR)
 */
export const getAllSalaries = async (
    req: Request<object, object, object, SalaryQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const {
            month,
            year,
            department,
            userId,
            status,
            page = '1',
            limit = '20',
        } = req.query;

        const pageNum = Math.max(1, parseInt(page, 10));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
        const skip = (pageNum - 1) * limitNum;

        // Build query
        const query: Record<string, unknown> = {};

        if (month) query.month = parseInt(month, 10);
        if (year) query.year = parseInt(year, 10);
        if (userId) query.userId = new Types.ObjectId(userId);
        if (status) query.paymentStatus = status;

        // Filter by department
        if (department) {
            const users = await User.find({ 'jobDetails.department': department }).select('_id');
            query.userId = { $in: users.map((u) => u._id) };
        }

        // Execute query
        const [salaries, total] = await Promise.all([
            Salary.find(query)
                .populate('userId', 'employeeId personalDetails.firstName personalDetails.lastName jobDetails.department profilePicture')
                .sort({ year: -1, month: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Salary.countDocuments(query),
        ]);

        // Calculate total payroll
        const totalPayroll = salaries.reduce((sum, s) => sum + s.netSalary, 0);
        const totalPages = Math.ceil(total / limitNum);

        res.status(200).json({
            success: true,
            salaries,
            totalPayroll: formatCurrency(totalPayroll),
            totalPayrollAmount: totalPayroll,
            pagination: {
                total,
                page: pageNum,
                pages: totalPages,
                limit: limitNum,
                hasNext: pageNum < totalPages,
                hasPrev: pageNum > 1,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Create salary record
 * @route   POST /api/salary
 * @access  Private (Admin/HR)
 */
export const createSalary = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { userId, month, year, components, deductions, attendanceDetails, remarks } =
            req.body as CreateSalaryBody;

        // Validate user
        if (!Types.ObjectId.isValid(userId)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        const user = await User.findById(userId);
        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        // Check if salary already exists for this month
        const existingSalary = await Salary.findOne({ userId, month, year });
        if (existingSalary) {
            res.status(400).json({
                success: false,
                message: `Salary record already exists for ${getMonthName(month)} ${year}`,
                existingSalaryId: existingSalary._id,
            });
            return;
        }

        // Calculate gross salary
        const grossSalary = calculateGrossSalary(components);

        // Get basic salary for PF calculation
        const basicSalary = components.basicSalary || grossSalary * 0.4;

        // Auto-calculate deductions if not provided
        let finalDeductions = deductions || {
            providentFund: 0,
            professionalTax: 0,
            incomeTax: 0,
            otherDeductions: 0
        };

        if (!deductions || Object.keys(deductions).length === 0) {
            const pf = calculatePF(basicSalary);
            const professionalTax = calculateProfessionalTax(grossSalary);
            const tds = calculateTDS(grossSalary * 12);

            finalDeductions = {
                providentFund: pf.employee,
                professionalTax: professionalTax,
                incomeTax: tds.monthly,
                otherDeductions: 0
            };
        }

        // Calculate net salary
        const netSalary = calculateNetSalary(grossSalary, finalDeductions);

        // Get attendance if not provided
        let attendanceData = attendanceDetails;
        if (!attendanceData) {
            const { startDate, endDate } = getMonthDateRange(month, year);
            const workingDays = getWorkingDaysInMonth(month, year);

            const attendanceRecords = await Attendance.find({
                userId,
                date: { $gte: startDate, $lte: endDate },
            });

            const presentDays = attendanceRecords.filter((a) => a.status === 'present').length;
            const leaveDays = attendanceRecords.filter((a) => a.status === 'leave').length;

            attendanceData = {
                workingDays,
                presentDays,
                leaveDays,
                unpaidLeaveDays: workingDays - presentDays - leaveDays,
            };
        }

        // Create salary record
        const salary = await Salary.create({
            userId,
            month,
            year,
            components,
            deductions: finalDeductions,
            grossSalary,
            netSalary,
            attendanceDetails: attendanceData,
            paymentStatus: 'pending',
            remarks,
            createdBy: req.user?._id,
        });

        logger.info('Salary created', {
            salaryId: salary._id,
            userId,
            month,
            year,
            netSalary,
        });

        res.status(201).json({
            success: true,
            message: 'Salary record created successfully',
            salary,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update salary record
 * @route   PUT /api/salary/:id
 * @access  Private (Admin/HR)
 */
export const updateSalary = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { components, deductions, paymentStatus, remarks } = req.body as UpdateSalaryBody;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid salary ID',
            });
            return;
        }

        const salary = await Salary.findById(id);
        if (!salary) {
            res.status(404).json({
                success: false,
                message: 'Salary record not found',
            });
            return;
        }

        // Cannot update paid salaries
        if (salary.paymentStatus === 'paid' && paymentStatus !== 'paid') {
            res.status(400).json({
                success: false,
                message: 'Cannot modify a paid salary record',
            });
            return;
        }

        // Update fields
        if (components) {
            salary.components = components;
            salary.grossSalary = calculateGrossSalary(components);
        }

        if (deductions) {
            salary.deductions = deductions;
        }

        // Recalculate net salary
        salary.netSalary = calculateNetSalary(
            salary.grossSalary,
            salary.deductions
        );

        if (paymentStatus) salary.paymentStatus = paymentStatus;
        if (remarks !== undefined) salary.remarks = remarks;

        await salary.save();

        logger.info('Salary updated', { salaryId: id, updatedBy: req.user?._id });

        res.status(200).json({
            success: true,
            message: 'Salary record updated',
            salary,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete salary record
 * @route   DELETE /api/salary/:id
 * @access  Private (Admin)
 */
export const deleteSalary = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid salary ID',
            });
            return;
        }

        const salary = await Salary.findById(id);
        if (!salary) {
            res.status(404).json({
                success: false,
                message: 'Salary record not found',
            });
            return;
        }

        // Cannot delete paid salaries
        if (salary.paymentStatus === 'paid') {
            res.status(400).json({
                success: false,
                message: 'Cannot delete a paid salary record',
            });
            return;
        }

        await salary.deleteOne();

        logger.warn('Salary deleted', { salaryId: id, deletedBy: req.user?._id });

        res.status(200).json({
            success: true,
            message: 'Salary record deleted',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Mark salary as paid
 * @route   PUT /api/salary/:id/pay
 * @access  Private (Admin/HR)
 */
export const markAsPaid = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { paymentMethod, transactionId } = req.body as MarkAsPaidBody;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid salary ID',
            });
            return;
        }

        if (!paymentMethod) {
            res.status(400).json({
                success: false,
                message: 'Payment method is required',
            });
            return;
        }

        const salary = await Salary.findById(id).populate(
            'userId',
            'email personalDetails.firstName'
        );

        if (!salary) {
            res.status(404).json({
                success: false,
                message: 'Salary record not found',
            });
            return;
        }

        if (salary.paymentStatus === 'paid') {
            res.status(400).json({
                success: false,
                message: 'Salary is already paid',
            });
            return;
        }

        // Update payment details
        salary.paymentStatus = 'paid';
        salary.paymentDate = new Date();
        salary.paymentMethod = paymentMethod;
        if (transactionId) salary.transactionId = transactionId;

        await salary.save();

        // Generate Salary Slip & Send Notification
        try {
            const fullUser = await User.findById(salary.userId);

            if (fullUser) {
                // Generate Slip Data
                const slipData = generateSalarySlipData(
                    {
                        month: salary.month,
                        year: salary.year,
                        components: salary.components,
                        deductions: salary.deductions,
                        grossSalary: salary.grossSalary,
                        netSalary: salary.netSalary,
                        paymentStatus: 'paid',
                        paymentDate: salary.paymentDate || new Date(),
                        paymentMethod: salary.paymentMethod,
                        transactionId: salary.transactionId,
                        attendanceDetails: {
                            workingDays: salary.attendanceDetails?.totalWorkingDays || 0,
                            presentDays: salary.attendanceDetails?.presentDays || 0,
                            leaveDays: salary.attendanceDetails?.paidLeaveDays || 0,
                            unpaidLeaveDays: salary.attendanceDetails?.unpaidLeaveDays || 0,
                        },
                    },
                    {
                        firstName: fullUser.personalDetails.firstName,
                        lastName: fullUser.personalDetails.lastName,
                        employeeId: fullUser.employeeId,
                        designation: fullUser.jobDetails.designation,
                        department: fullUser.jobDetails.department,
                        email: fullUser.email,
                        joiningDate: fullUser.jobDetails.joiningDate,
                    },
                    {
                        name: 'Dayflow HRMS',
                        address: 'Your Company Address',
                    }
                );

                // Generate PDF
                const pdfBuffer = await generatePDF(slipData);

                // Upload to Cloudinary
                const folder = `dayflow-hrms/payslips/${salary.year}/${salary.month}`;
                const uploadResult = await uploadDocument(pdfBuffer, folder);

                if (uploadResult.success && uploadResult.secure_url) {
                    // Save to User's documents
                    fullUser.documents.payslips.push(uploadResult.secure_url);
                    await fullUser.save();
                }

                // Send Email with Attachment
                await sendEmail({
                    to: fullUser.email,
                    subject: `Salary Credited - ${getMonthName(salary.month)} ${salary.year}`,
                    html: salaryProcessedTemplate(
                        fullUser.personalDetails.firstName,
                        getMonthName(salary.month),
                        salary.year,
                        salary.netSalary.toLocaleString('en-IN')
                    ),
                    attachments: [
                        {
                            filename: `Salary_Slip_${getMonthName(salary.month)}_${salary.year}.pdf`,
                            content: pdfBuffer,
                            contentType: 'application/pdf',
                        },
                    ],
                });
            }
        } catch (error) {
            logger.error('Failed to generate/upload/email salary slip', { error });
            // We continue even if this fails, as the payment itself is recorded.
        }

        // Emit socket event
        try {
            const io = req.app.get('io');
            if (io) {
                io.to(`user_${salary.userId._id}`).emit('salary-processed', {
                    month: getMonthName(salary.month),
                    year: salary.year,
                    netSalary: salary.netSalary,
                });
                console.log('📡 Emitted event: salary-processed');
            }

            // Create notification
            await Notification.create({
                userId: salary.userId._id,
                type: 'success',
                title: 'Salary Processed',
                message: `Your salary for ${getMonthName(salary.month)} ${salary.year} has been processed.`,
                isRead: false,
                link: '/payslips'
            });
        } catch (error) {
            logger.error('Failed to send salary notification/socket', { error });
        }

        logger.info('Salary marked as paid', {
            salaryId: id,
            paymentMethod,
            markedBy: req.user?._id,
        });

        res.status(200).json({
            success: true,
            message: 'Salary marked as paid',
            salary,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get salary statistics
 * @route   GET /api/salary/stats
 * @access  Private (Admin/HR)
 */
export const getSalaryStats = async (
    req: Request<object, object, object, SalaryQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { year } = req.query;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();

        // Get monthly payroll
        const monthlyPayroll = await Salary.aggregate([
            { $match: { year: targetYear } },
            {
                $group: {
                    _id: '$month',
                    totalGross: { $sum: '$grossSalary' },
                    totalNet: { $sum: '$netSalary' },
                    count: { $sum: 1 },
                    paid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, 1, 0] } },
                    pending: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'pending'] }, 1, 0] } },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        // Format monthly data
        const monthlyData = monthlyPayroll.map((m) => ({
            month: getMonthName(m._id),
            monthNum: m._id,
            totalGross: m.totalGross,
            totalNet: m.totalNet,
            count: m.count,
            paid: m.paid,
            pending: m.pending,
        }));

        // Department-wise breakdown
        const departmentPayroll = await Salary.aggregate([
            { $match: { year: targetYear } },
            {
                $lookup: {
                    from: 'users',
                    localField: 'userId',
                    foreignField: '_id',
                    as: 'user',
                },
            },
            { $unwind: '$user' },
            {
                $group: {
                    _id: '$user.jobDetails.department',
                    totalPayroll: { $sum: '$netSalary' },
                    avgSalary: { $avg: '$netSalary' },
                    count: { $sum: 1 },
                },
            },
        ]);

        // Calculate overall stats
        const overallStats = await Salary.aggregate([
            { $match: { year: targetYear } },
            {
                $group: {
                    _id: null,
                    totalPayroll: { $sum: '$netSalary' },
                    avgSalary: { $avg: '$netSalary' },
                    maxSalary: { $max: '$netSalary' },
                    minSalary: { $min: '$netSalary' },
                    pendingCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'pending'] }, 1, 0] } },
                    paidCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, 1, 0] } },
                },
            },
        ]);

        const stats = overallStats[0] || {
            totalPayroll: 0,
            avgSalary: 0,
            maxSalary: 0,
            minSalary: 0,
            pendingCount: 0,
            paidCount: 0,
        };

        res.status(200).json({
            success: true,
            year: targetYear,
            stats: {
                totalPayroll: formatCurrency(stats.totalPayroll),
                avgSalary: formatCurrency(Math.round(stats.avgSalary)),
                maxSalary: formatCurrency(stats.maxSalary),
                minSalary: formatCurrency(stats.minSalary),
                pendingPayments: stats.pendingCount,
                completedPayments: stats.paidCount,
            },
            monthlyBreakdown: monthlyData,
            departmentBreakdown: departmentPayroll,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Export salaries
 * @route   GET /api/salary/export
 * @access  Private (Admin/HR)
 */
export const exportSalaries = async (
    req: Request<object, object, object, SalaryQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { month, year, format = 'json' } = req.query;

        const query: Record<string, unknown> = {};
        if (month) query.month = parseInt(month, 10);
        if (year) query.year = parseInt(year, 10);

        const salaries = await Salary.find(query)
            .populate('userId', 'employeeId personalDetails.firstName personalDetails.lastName email jobDetails.department')
            .sort({ year: -1, month: -1 })
            .lean();

        // Format data for export
        const exportData = salaries.map((salary) => {
            const user = salary.userId as unknown as {
                employeeId: string;
                personalDetails: { firstName: string; lastName: string };
                email: string;
                jobDetails: { department: string };
            };

            return {
                employeeId: user?.employeeId || '',
                name: user ? `${user.personalDetails.firstName} ${user.personalDetails.lastName}` : '',
                email: user?.email || '',
                department: user?.jobDetails?.department || '',
                month: getMonthName(salary.month),
                year: salary.year,
                grossSalary: salary.grossSalary,
                netSalary: salary.netSalary,
                totalDeductions: calculateTotalDeductions(salary.deductions),
                paymentStatus: salary.paymentStatus,
                paymentDate: salary.paymentDate ? formatDateString(salary.paymentDate) : '',
                paymentMethod: salary.paymentMethod || '',
                transactionId: salary.transactionId || '',
            };
        });

        if (format === 'csv') {
            const headers = Object.keys(exportData[0] || {}).join(',');
            const rows = exportData.map((row) => Object.values(row).join(','));
            const csv = [headers, ...rows].join('\n');

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader(
                'Content-Disposition',
                `attachment; filename=payroll-${formatDateString(new Date())}.csv`
            );
            res.send(csv);
        } else {
            res.status(200).json({
                success: true,
                count: exportData.length,
                data: exportData,
            });
        }
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get user yearly salary
 * @route   GET /api/salary/user/:id/yearly
 * @access  Private (Admin/HR)
 */
export const getUserYearlySalary = async (
    req: Request<UserIdParams, object, object, SalaryQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { year } = req.query;
        const requestingUser = req.user!;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        // Permission check
        const isAdminOrHR = requestingUser.role === 'admin' || requestingUser.role === 'hr';
        if (!isAdminOrHR && requestingUser._id.toString() !== id) {
            res.status(403).json({
                success: false,
                message: 'You can only view your own salary history',
            });
            return;
        }

        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();

        const user = await User.findById(id).select('employeeId personalDetails jobDetails');
        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        // Get all salaries for the year
        const salaries = await Salary.find({
            userId: id,
            year: targetYear,
        }).sort({ month: 1 });

        // Calculate totals
        const monthlyBreakdown = salaries.map((s) => ({
            id: s._id,
            month: getMonthName(s.month),
            monthNum: s.month,
            grossSalary: s.grossSalary,
            netSalary: s.netSalary,
            deductions: calculateTotalDeductions(s.deductions),
            status: s.paymentStatus,
        }));

        const totalGross = salaries.reduce((sum, s) => sum + s.grossSalary, 0);
        const totalNet = salaries.reduce((sum, s) => sum + s.netSalary, 0);
        const totalDeductions = salaries.reduce(
            (sum, s) => sum + calculateTotalDeductions(s.deductions),
            0
        );

        res.status(200).json({
            success: true,
            employee: {
                id: user._id,
                employeeId: user.employeeId,
                name: `${user.personalDetails.firstName} ${user.personalDetails.lastName}`,
                department: user.jobDetails.department,
            },
            year: targetYear,
            yearlySalary: monthlyBreakdown,
            totalCTC: {
                gross: formatCurrency(totalGross),
                net: formatCurrency(totalNet),
                deductions: formatCurrency(totalDeductions),
                grossAmount: totalGross,
                netAmount: totalNet,
            },
        });
    } catch (error) {
        next(error);
    }
};

export default {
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
};
