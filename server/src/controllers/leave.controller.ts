/**
 * Leave Controller
 * 
 * Handles leave management:
 * - Leave application
 * - Approval/Rejection workflow
 * - Leave balance tracking
 * - Statistics and reporting
 */

import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import Leave from '../models/Leave.model';
import User from '../models/User.model';
import Attendance from '../models/Attendance.model';
import Notification from '../models/Notification.model';
import { AuthRequest } from '../middlewares/auth.middleware';
import { logger } from '../middlewares/logger.middleware';
import { uploadDocument, deleteByUrl } from '../utils/cloudinary';
import { fileToDataUri } from '../middlewares/upload.middleware';
import { sendLeaveNotification } from '../utils/sendEmail';
import {
    calculateLeaveDays,
    getLeaveDatesArray,
    checkLeaveConflict,
    getLeaveBalance,
    validateLeaveBalance,
    updateLeaveBalance,
    validateLeaveRequest,
    isMedicalCertificateRequired,
    LeaveType,
} from '../utils/leaveHelpers';
import {
    getStartOfDay,
    getEndOfDay,
    getMonthDateRange,
    formatDateString,
    getMonthName,
} from '../utils/dateHelpers';

// =====================================
// INTERFACES
// =====================================

interface IdParams {
    id: string;
}

interface ApplyLeaveBody {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    attachments?: string[];
}

interface ApproveRejectBody {
    comments?: string;
}

interface LeaveQuery {
    status?: string;
    leaveType?: string;
    startDate?: string;
    endDate?: string;
    userId?: string;
    year?: string;
    month?: string;
    department?: string;
    page?: string;
    limit?: string;
}

// =====================================
// EMPLOYEE CONTROLLERS
// =====================================

/**
 * @desc    Apply for leave
 * @route   POST /api/leaves
 * @access  Private
 */
export const applyLeave = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const userId = req.user?._id;
        const { leaveType, startDate, endDate, reason, attachments } = req.body as ApplyLeaveBody;

        const start = getStartOfDay(new Date(startDate));
        const end = getStartOfDay(new Date(endDate));

        // Calculate working days
        const totalDays = calculateLeaveDays(start, end);

        if (totalDays === 0) {
            res.status(400).json({
                success: false,
                message: 'Selected dates contain only weekends. Please choose different dates.',
            });
            return;
        }

        // Validate leave request
        const validation = validateLeaveRequest(start, end, leaveType, reason, totalDays);
        if (!validation.valid) {
            res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: validation.errors,
            });
            return;
        }

        // Check for conflicts
        const conflict = await checkLeaveConflict(userId!, start, end);
        if (conflict.hasConflict) {
            res.status(400).json({
                success: false,
                message: 'Leave dates overlap with an existing leave request',
                conflictingLeave: conflict.conflictingLeave,
            });
            return;
        }

        // Validate leave balance
        const balanceCheck = await validateLeaveBalance(userId!, leaveType, totalDays);
        if (!balanceCheck.valid) {
            res.status(400).json({
                success: false,
                message: balanceCheck.message,
                available: balanceCheck.available,
                requested: totalDays,
            });
            return;
        }

        // Check if medical certificate required
        const medicalRequired = isMedicalCertificateRequired(leaveType, totalDays);

        // Create leave request
        const leave = await Leave.create({
            userId,
            leaveType,
            startDate: start,
            endDate: end,
            totalDays,
            reason,
            attachments: attachments || [],
            status: 'pending',
            appliedOn: new Date(),
        });

        // Deduct from leave balance temporarily
        await updateLeaveBalance(userId!, leaveType, totalDays, 'deduct');

        // Get updated balance
        const newBalance = await getLeaveBalance(userId!);

        logger.info('Leave applied', {
            userId,
            leaveType,
            totalDays,
            startDate: formatDateString(start),
            endDate: formatDateString(end),
        });

        // Send notification to HR/Admin
        try {
            const io = req.app.get('io');
            if (io) {
                io.to('admins').emit('leave-request-created', {
                    employeeName: `${req.user?.personalDetails.firstName} ${req.user?.personalDetails.lastName}`,
                    leaveType: leave.leaveType,
                    startDate: leave.startDate,
                    endDate: leave.endDate,
                    totalDays: leave.totalDays,
                });
                console.log('📡 Emitted event: leave-request-created');
            }

            // Create notification for admins
            const admins = await User.find({ role: { $in: ['admin', 'hr'] } }).select('_id');
            const notifications = admins.map(admin => ({
                userId: admin._id,
                type: 'info',
                title: 'New Leave Request',
                message: `${req.user?.personalDetails.firstName} ${req.user?.personalDetails.lastName} has applied for ${leave.totalDays} days of ${leave.leaveType} leave`,
                isRead: false,
                link: '/admin/leave-approvals'
            }));

            if (notifications.length > 0) {
                await Notification.insertMany(notifications);
            }
        } catch (error) {
            logger.error('Failed to send notifications', { error });
        }

        res.status(201).json({
            success: true,
            message: 'Leave application submitted successfully',
            leave,
            leaveBalance: newBalance,
            warnings: medicalRequired
                ? ['Medical certificate is required for sick leave exceeding 3 days']
                : [],
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get my leaves
 * @route   GET /api/leaves/my-leaves
 * @access  Private
 */
export const getMyLeaves = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const userId = req.user?._id;
        const { status, year } = req.query as LeaveQuery;

        // Build query
        const query: Record<string, unknown> = { userId };

        if (status) {
            query.status = status;
        }

        if (year) {
            const yearNum = parseInt(year, 10);
            query.startDate = {
                $gte: new Date(yearNum, 0, 1),
                $lte: new Date(yearNum, 11, 31),
            };
        }

        const leaves = await Leave.find(query)
            .sort({ appliedOn: -1 })
            .populate('reviewedBy', 'personalDetails.firstName personalDetails.lastName')
            .lean();

        const leaveBalance = await getLeaveBalance(userId!);

        res.status(200).json({
            success: true,
            count: leaves.length,
            leaves,
            leaveBalance,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get leave by ID
 * @route   GET /api/leaves/:id
 * @access  Private
 */
export const getLeaveById = async (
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
                message: 'Invalid leave ID',
            });
            return;
        }

        const leave = await Leave.findById(id)
            .populate('userId', 'employeeId personalDetails.firstName personalDetails.lastName email jobDetails.department profilePicture')
            .populate('reviewedBy', 'personalDetails.firstName personalDetails.lastName');

        if (!leave) {
            res.status(404).json({
                success: false,
                message: 'Leave not found',
            });
            return;
        }

        // Check permission
        const isAdminOrHR = requestingUser?.role === 'admin' || requestingUser?.role === 'hr';
        const isOwner = (leave.userId as unknown as { _id: Types.ObjectId })._id.toString() === requestingUser?._id.toString();

        if (!isAdminOrHR && !isOwner) {
            res.status(403).json({
                success: false,
                message: 'You can only view your own leave requests',
            });
            return;
        }

        res.status(200).json({
            success: true,
            leave,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Cancel leave
 * @route   DELETE /api/leaves/:id
 * @access  Private
 */
export const cancelLeave = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.user?._id;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid leave ID',
            });
            return;
        }

        const leave = await Leave.findById(id);

        if (!leave) {
            res.status(404).json({
                success: false,
                message: 'Leave not found',
            });
            return;
        }

        // Check ownership
        if (leave.userId.toString() !== userId?.toString()) {
            res.status(403).json({
                success: false,
                message: 'You can only cancel your own leave requests',
            });
            return;
        }

        // Check if cancellable
        if (leave.status !== 'pending') {
            res.status(400).json({
                success: false,
                message: 'Only pending leave requests can be cancelled',
                currentStatus: leave.status,
            });
            return;
        }

        // Restore leave balance
        await updateLeaveBalance(userId!, leave.leaveType as LeaveType, leave.totalDays, 'restore');

        // Update status to cancelled
        (leave as unknown as { status: string }).status = 'cancelled';
        await leave.save();

        const newBalance = await getLeaveBalance(userId!);

        logger.info('Leave cancelled', { leaveId: id, userId });

        res.status(200).json({
            success: true,
            message: 'Leave request cancelled successfully',
            leaveBalance: newBalance,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Upload leave attachment
 * @route   POST /api/leaves/:id/attachment
 * @access  Private
 */
export const uploadLeaveAttachment = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const userId = req.user?._id;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid leave ID',
            });
            return;
        }

        if (!req.file) {
            res.status(400).json({
                success: false,
                message: 'Please upload a file',
            });
            return;
        }

        const leave = await Leave.findById(id);

        if (!leave) {
            res.status(404).json({
                success: false,
                message: 'Leave not found',
            });
            return;
        }

        // Check ownership or admin
        const isAdmin = req.user?.role === 'admin' || req.user?.role === 'hr';
        if (leave.userId.toString() !== userId?.toString() && !isAdmin) {
            res.status(403).json({
                success: false,
                message: 'You can only upload attachments for your own leave requests',
            });
            return;
        }

        // Upload to Cloudinary
        const dataUri = fileToDataUri(req.file);
        const uploadResult = await uploadDocument(dataUri, 'dayflow-hrms/leave-attachments');

        if (!uploadResult.success) {
            res.status(500).json({
                success: false,
                message: 'Failed to upload attachment',
                error: uploadResult.error,
            });
            return;
        }

        // Add to attachments array
        leave.attachments = leave.attachments || [];
        leave.attachments.push(uploadResult.secure_url!);
        await leave.save();

        logger.info('Leave attachment uploaded', { leaveId: id, userId });

        res.status(200).json({
            success: true,
            message: 'Attachment uploaded successfully',
            attachment: uploadResult.secure_url,
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// ADMIN/HR CONTROLLERS
// =====================================

/**
 * @desc    Get all leaves
 * @route   GET /api/leaves/all
 * @access  Private (Admin/HR)
 */
export const getAllLeaves = async (
    req: Request<object, object, object, LeaveQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const {
            status,
            leaveType,
            startDate,
            endDate,
            userId,
            department,
            page = '1',
            limit = '20',
        } = req.query;

        const pageNum = Math.max(1, parseInt(page, 10));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
        const skip = (pageNum - 1) * limitNum;

        // Build query
        const query: Record<string, unknown> = {};

        if (status) {
            query.status = status;
        }

        if (leaveType) {
            query.leaveType = leaveType;
        }

        if (userId) {
            query.userId = new Types.ObjectId(userId);
        }

        if (startDate && endDate) {
            query.startDate = {
                $gte: getStartOfDay(new Date(startDate)),
                $lte: getEndOfDay(new Date(endDate)),
            };
        }

        // Filter by department
        if (department) {
            const users = await User.find({ 'jobDetails.department': department }).select('_id');
            query.userId = { $in: users.map((u) => u._id) };
        }

        // Execute query with custom sort (pending first)
        const [leaves, total] = await Promise.all([
            Leave.find(query)
                .populate('userId', 'employeeId personalDetails.firstName personalDetails.lastName email jobDetails.department profilePicture')
                .populate('reviewedBy', 'personalDetails.firstName personalDetails.lastName')
                .sort({ status: 1, appliedOn: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Leave.countDocuments(query),
        ]);

        const totalPages = Math.ceil(total / limitNum);

        res.status(200).json({
            success: true,
            leaves,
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
 * @desc    Approve leave
 * @route   PUT /api/leaves/:id/approve
 * @access  Private (Admin/HR)
 */
export const approveLeave = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { comments } = req.body as ApproveRejectBody;
        const reviewerId = req.user?._id;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid leave ID',
            });
            return;
        }

        const leave = await Leave.findById(id).populate('userId', 'email personalDetails.firstName');

        if (!leave) {
            res.status(404).json({
                success: false,
                message: 'Leave not found',
            });
            return;
        }

        if (leave.status !== 'pending') {
            res.status(400).json({
                success: false,
                message: 'Only pending leaves can be approved',
                currentStatus: leave.status,
            });
            return;
        }

        // Update leave status
        leave.status = 'approved';
        leave.reviewedBy = reviewerId;
        leave.reviewedOn = new Date();
        leave.adminComments = comments || '';
        await leave.save();

        // Create attendance records for leave dates
        const leaveDates = getLeaveDatesArray(leave.startDate, leave.endDate);
        for (const date of leaveDates) {
            await Attendance.findOneAndUpdate(
                {
                    userId: leave.userId,
                    date: { $gte: getStartOfDay(date), $lte: getEndOfDay(date) },
                },
                {
                    userId: leave.userId,
                    date: getStartOfDay(date),
                    status: 'leave',
                    remarks: `${leave.leaveType} leave`,
                },
                { upsert: true, new: true }
            );
        }

        // Send notification to employee
        const user = leave.userId as unknown as { _id: Types.ObjectId; email: string; personalDetails: { firstName: string } };

        try {
            // Socket emission
            const io = req.app.get('io');
            if (io) {
                io.to(`user_${user._id}`).emit('leave-request-updated', {
                    status: 'approved',
                    leaveType: leave.leaveType,
                    startDate: leave.startDate,
                    endDate: leave.endDate,
                    adminComments: comments || '',
                });
                console.log('📡 Emitted event: leave-request-updated (approved)');
            }

            // Create notification
            await Notification.create({
                userId: user._id,
                type: 'success',
                title: 'Leave Approved',
                message: `Your ${leave.leaveType} leave request has been approved`,
                isRead: false,
                link: '/my-leaves'
            });

            await sendLeaveNotification(
                user.email,
                user.personalDetails.firstName,
                'approved',
                leave.leaveType,
                leave.startDate.toISOString(),
                leave.endDate.toISOString(),
                comments
            );
        } catch (emailError) {
            logger.error('Failed to send leave approval notifications', { error: emailError });
        }

        logger.info('Leave approved', { leaveId: id, reviewerId });

        res.status(200).json({
            success: true,
            message: 'Leave approved successfully',
            leave,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Reject leave
 * @route   PUT /api/leaves/:id/reject
 * @access  Private (Admin/HR)
 */
export const rejectLeave = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { comments } = req.body as ApproveRejectBody;
        const reviewerId = req.user?._id;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid leave ID',
            });
            return;
        }

        // Comments required for rejection
        if (!comments || comments.trim().length < 5) {
            res.status(400).json({
                success: false,
                message: 'Please provide a reason for rejection (at least 5 characters)',
            });
            return;
        }

        const leave = await Leave.findById(id).populate('userId', 'email personalDetails.firstName');

        if (!leave) {
            res.status(404).json({
                success: false,
                message: 'Leave not found',
            });
            return;
        }

        if (leave.status !== 'pending') {
            res.status(400).json({
                success: false,
                message: 'Only pending leaves can be rejected',
                currentStatus: leave.status,
            });
            return;
        }

        // Restore leave balance
        await updateLeaveBalance(
            (leave.userId as unknown as { _id: Types.ObjectId })._id,
            leave.leaveType as LeaveType,
            leave.totalDays,
            'restore'
        );

        // Update leave status
        leave.status = 'rejected';
        leave.reviewedBy = reviewerId;
        leave.reviewedOn = new Date();
        leave.adminComments = comments;
        await leave.save();

        // Send notification to employee
        const user = leave.userId as unknown as { _id: Types.ObjectId; email: string; personalDetails: { firstName: string } };

        try {
            // Socket emission
            const io = req.app.get('io');
            if (io) {
                io.to(`user_${user._id}`).emit('leave-request-updated', {
                    status: 'rejected',
                    leaveType: leave.leaveType,
                    adminComments: comments,
                });
                console.log('📡 Emitted event: leave-request-updated (rejected)');
            }

            // Create notification
            await Notification.create({
                userId: user._id,
                type: 'error',
                title: 'Leave Rejected',
                message: comments ? `Your ${leave.leaveType} leave was rejected: ${comments}` : `Your ${leave.leaveType} leave request was rejected`,
                isRead: false,
                link: '/my-leaves'
            });

            await sendLeaveNotification(
                user.email,
                user.personalDetails.firstName,
                'rejected',
                leave.leaveType,
                leave.startDate.toISOString(),
                leave.endDate.toISOString(),
                comments
            );
        } catch (emailError) {
            logger.error('Failed to send leave rejection notifications', { error: emailError });
        }

        logger.info('Leave rejected', { leaveId: id, reviewerId, reason: comments });

        res.status(200).json({
            success: true,
            message: 'Leave rejected',
            leave,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get leave statistics
 * @route   GET /api/leaves/stats
 * @access  Private (Admin/HR)
 */
export const getLeaveStats = async (
    req: Request<object, object, object, LeaveQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { month, year, department } = req.query;

        const targetMonth = month ? parseInt(month, 10) : new Date().getMonth() + 1;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();
        const { startDate, endDate } = getMonthDateRange(targetMonth, targetYear);

        // Get user filter for department
        let userFilter: Record<string, unknown> = {};
        if (department) {
            const users = await User.find({ 'jobDetails.department': department }).select('_id');
            userFilter = { userId: { $in: users.map((u) => u._id) } };
        }

        // Get statistics
        const [pendingCount, approvedCount, rejectedCount, leaveTypeBreakdown, departmentStats] = await Promise.all([
            Leave.countDocuments({ ...userFilter, status: 'pending' }),
            Leave.countDocuments({
                ...userFilter,
                status: 'approved',
                reviewedOn: { $gte: startDate, $lte: endDate },
            }),
            Leave.countDocuments({
                ...userFilter,
                status: 'rejected',
                reviewedOn: { $gte: startDate, $lte: endDate },
            }),
            Leave.aggregate([
                {
                    $match: {
                        ...userFilter,
                        startDate: { $gte: startDate, $lte: endDate },
                    },
                },
                {
                    $group: {
                        _id: '$leaveType',
                        count: { $sum: 1 },
                        totalDays: { $sum: '$totalDays' },
                    },
                },
            ]),
            Leave.aggregate([
                {
                    $match: {
                        startDate: { $gte: startDate, $lte: endDate },
                    },
                },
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
                        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
                        approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
                        rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
                        totalDays: { $sum: '$totalDays' },
                    },
                },
            ]),
        ]);

        res.status(200).json({
            success: true,
            stats: {
                month: getMonthName(targetMonth),
                year: targetYear,
                summary: {
                    pending: pendingCount,
                    approvedThisMonth: approvedCount,
                    rejectedThisMonth: rejectedCount,
                },
                byLeaveType: leaveTypeBreakdown,
                byDepartment: departmentStats,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get leave calendar
 * @route   GET /api/leaves/calendar
 * @access  Private (Admin/HR)
 */
export const getLeaveCalendar = async (
    req: Request<object, object, object, LeaveQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { month, year } = req.query;

        const targetMonth = month ? parseInt(month, 10) : new Date().getMonth() + 1;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();
        const { startDate, endDate } = getMonthDateRange(targetMonth, targetYear);

        // Get approved leaves for the month
        const leaves = await Leave.find({
            status: 'approved',
            $or: [
                { startDate: { $gte: startDate, $lte: endDate } },
                { endDate: { $gte: startDate, $lte: endDate } },
                { startDate: { $lte: startDate }, endDate: { $gte: endDate } },
            ],
        })
            .populate('userId', 'employeeId personalDetails.firstName personalDetails.lastName jobDetails.department profilePicture')
            .lean();

        // Transform to calendar format
        const calendarData = leaves.map((leave) => {
            const user = leave.userId as unknown as {
                _id: Types.ObjectId;
                employeeId: string;
                personalDetails: { firstName: string; lastName: string };
                jobDetails: { department: string };
                profilePicture?: string;
            };

            return {
                id: leave._id,
                title: `${user.personalDetails.firstName} ${user.personalDetails.lastName} - ${leave.leaveType}`,
                start: leave.startDate,
                end: leave.endDate,
                leaveType: leave.leaveType,
                totalDays: leave.totalDays,
                employee: {
                    id: user._id,
                    employeeId: user.employeeId,
                    name: `${user.personalDetails.firstName} ${user.personalDetails.lastName}`,
                    department: user.jobDetails.department,
                    profilePicture: user.profilePicture,
                },
            };
        });

        res.status(200).json({
            success: true,
            month: getMonthName(targetMonth),
            year: targetYear,
            leaveCalendar: calendarData,
        });
    } catch (error) {
        next(error);
    }
};

export default {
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
};
