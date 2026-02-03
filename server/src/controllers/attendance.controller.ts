/**
 * Attendance Controller
 * 
 * Handles attendance management:
 * - Check-in/Check-out
 * - Attendance records
 * - Statistics and reports
 * - Admin manual marking
 */

import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import Attendance from '../models/Attendance.model';
import User from '../models/User.model';
import Notification from '../models/Notification.model';
import { AuthRequest } from '../middlewares/auth.middleware';
import { logger } from '../middlewares/logger.middleware';
import {
    getStartOfDay,
    getEndOfDay,
    getMonthDateRange,
    getCurrentMonthRange,
    calculateWorkHours,
    isLateArrival,
    formatDateString,
    isValidLatitude,
    isValidLongitude,
    isFutureDate,
    getWorkingDaysInMonth,
    formatDate,
    getMonthName,
} from '../utils/dateHelpers';

// =====================================
// INTERFACES
// =====================================

interface IdParams {
    id: string;
}

interface CheckInBody {
    location?: {
        latitude: number;
        longitude: number;
        address?: string;
    };
}

interface MarkAttendanceBody {
    userId: string;
    date: string;
    status: 'present' | 'absent' | 'half-day' | 'leave' | 'holiday';
    remarks?: string;
}

interface UpdateAttendanceBody {
    status?: 'present' | 'absent' | 'half-day' | 'leave' | 'holiday';
    checkIn?: string;
    checkOut?: string;
    remarks?: string;
}

interface AttendanceQuery {
    startDate?: string;
    endDate?: string;
    month?: string;
    year?: string;
    date?: string;
    userId?: string;
    department?: string;
    status?: string;
    page?: string;
    limit?: string;
}

// =====================================
// EMPLOYEE CONTROLLERS
// =====================================

/**
 * @desc    Check in for the day
 * @route   POST /api/attendance/check-in
 * @access  Private
 */
export const checkIn = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const userId = req.user?._id;
        const { location } = req.body as CheckInBody;

        const today = getStartOfDay(new Date());
        const todayEnd = getEndOfDay(new Date());

        // Check if already checked in today
        const existingAttendance = await Attendance.findOne({
            userId,
            date: { $gte: today, $lte: todayEnd },
        });

        if (existingAttendance) {
            if (existingAttendance.checkIn) {
                res.status(400).json({
                    success: false,
                    message: 'You have already checked in today',
                    checkInTime: existingAttendance.checkIn,
                });
                return;
            }
        }

        // Validate location if provided
        if (location) {
            if (!isValidLatitude(location.latitude)) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid latitude. Must be between -90 and 90',
                });
                return;
            }
            if (!isValidLongitude(location.longitude)) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid longitude. Must be between -180 and 180',
                });
                return;
            }
        }

        const now = new Date();
        const isLate = isLateArrival(now);

        // Create or update attendance
        const attendance = existingAttendance || new Attendance({
            userId,
            date: today,
        });

        attendance.checkIn = now;
        attendance.status = 'present';
        attendance.isLate = isLate;
        if (location) {
            attendance.location = {
                latitude: location.latitude,
                longitude: location.longitude,
                address: location.address || '',
            };
        }

        await attendance.save();

        // Emit socket event to admins
        try {
            const io = req.app.get('io');
            if (io) {
                io.to('admins').emit('attendance-marked', {
                    userId: attendance.userId,
                    date: attendance.date,
                    status: attendance.status,
                    checkIn: attendance.checkIn,
                });
                console.log('📡 Emitted event: attendance-marked (check-in)');
            }
        } catch (error) {
            logger.error('Failed to emit socket event', { error });
        }

        logger.info('Check-in recorded', { userId, isLate });

        res.status(201).json({
            success: true,
            message: isLate ? 'Checked in (Late)' : 'Checked in successfully',
            attendance: {
                id: attendance._id,
                date: formatDateString(attendance.date),
                checkIn: attendance.checkIn,
                isLate: attendance.isLate,
                status: attendance.status,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Check out for the day
 * @route   POST /api/attendance/check-out
 * @access  Private
 */
export const checkOut = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const userId = req.user?._id;

        const today = getStartOfDay(new Date());
        const todayEnd = getEndOfDay(new Date());

        // Find today's attendance
        const attendance = await Attendance.findOne({
            userId,
            date: { $gte: today, $lte: todayEnd },
        });

        if (!attendance) {
            res.status(400).json({
                success: false,
                message: 'You have not checked in today',
            });
            return;
        }

        if (!attendance.checkIn) {
            res.status(400).json({
                success: false,
                message: 'You have not checked in today',
            });
            return;
        }

        if (attendance.checkOut) {
            res.status(400).json({
                success: false,
                message: 'You have already checked out today',
                checkOutTime: attendance.checkOut,
            });
            return;
        }

        const now = new Date();
        attendance.checkOut = now;
        attendance.workHours = calculateWorkHours(attendance.checkIn, now);

        // Check if half-day (less than 4 hours)
        if (attendance.workHours < 4) {
            attendance.status = 'half-day';
        }

        await attendance.save();

        // Emit socket event to admins
        try {
            const io = req.app.get('io');
            if (io) {
                io.to('admins').emit('attendance-marked', {
                    userId: attendance.userId,
                    date: attendance.date,
                    status: attendance.status,
                    checkOut: attendance.checkOut,
                    workHours: attendance.workHours,
                });
                console.log('📡 Emitted event: attendance-marked (check-out)');
            }
        } catch (error) {
            logger.error('Failed to emit socket event', { error });
        }

        logger.info('Check-out recorded', { userId, workHours: attendance.workHours });

        res.status(200).json({
            success: true,
            message: 'Checked out successfully',
            attendance: {
                id: attendance._id,
                date: formatDateString(attendance.date),
                checkIn: attendance.checkIn,
                checkOut: attendance.checkOut,
                workHours: attendance.workHours,
                status: attendance.status,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get today's attendance status
 * @route   GET /api/attendance/today
 * @access  Private
 */
export const getTodayStatus = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const userId = req.user?._id;
        const today = getStartOfDay(new Date());
        const todayEnd = getEndOfDay(new Date());

        const attendance = await Attendance.findOne({
            userId,
            date: { $gte: today, $lte: todayEnd },
        });

        res.status(200).json({
            success: true,
            attendance,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get my attendance records
 * @route   GET /api/attendance/my-attendance
 * @access  Private
 */
export const getMyAttendance = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const userId = req.user?._id;
        const { startDate, endDate, month, year } = req.query as AttendanceQuery;

        let dateFilter: { startDate: Date; endDate: Date };

        if (startDate && endDate) {
            dateFilter = {
                startDate: getStartOfDay(new Date(startDate)),
                endDate: getEndOfDay(new Date(endDate)),
            };
        } else if (month && year) {
            dateFilter = getMonthDateRange(parseInt(month, 10), parseInt(year, 10));
        } else {
            dateFilter = getCurrentMonthRange();
        }

        const attendance = await Attendance.find({
            userId,
            date: { $gte: dateFilter.startDate, $lte: dateFilter.endDate },
        }).sort({ date: -1 });

        // Calculate stats
        const stats = {
            totalDays: attendance.length,
            presentDays: attendance.filter((a) => a.status === 'present').length,
            absentDays: attendance.filter((a) => a.status === 'absent').length,
            halfDays: attendance.filter((a) => a.status === 'half-day').length,
            leaveDays: attendance.filter((a) => a.status === 'leave').length,
            holidays: attendance.filter((a) => a.status === 'holiday').length,
            lateDays: attendance.filter((a) => a.isLate).length,
            avgWorkHours: attendance.length > 0
                ? Math.round(
                    (attendance.reduce((sum, a) => sum + (a.workHours || 0), 0) / attendance.length) * 100
                ) / 100
                : 0,
        };

        res.status(200).json({
            success: true,
            attendance,
            stats,
            dateRange: {
                startDate: dateFilter.startDate,
                endDate: dateFilter.endDate,
            },
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// ADMIN/HR CONTROLLERS
// =====================================

/**
 * @desc    Get all attendance records
 * @route   GET /api/attendance/all
 * @access  Private (Admin/HR)
 */
export const getAllAttendance = async (
    req: Request<object, object, object, AttendanceQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const {
            date,
            startDate,
            endDate,
            userId,
            department,
            status,
            page = '1',
            limit = '20',
        } = req.query;

        const pageNum = Math.max(1, parseInt(page, 10));
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
        const skip = (pageNum - 1) * limitNum;

        // Build query
        const query: Record<string, unknown> = {};

        // Date filters
        if (date) {
            const targetDate = new Date(date);
            query.date = {
                $gte: getStartOfDay(targetDate),
                $lte: getEndOfDay(targetDate),
            };
        } else if (startDate && endDate) {
            query.date = {
                $gte: getStartOfDay(new Date(startDate)),
                $lte: getEndOfDay(new Date(endDate)),
            };
        }

        if (userId) {
            query.userId = new Types.ObjectId(userId);
        }

        if (status) {
            query.status = status;
        }

        // Filter by department (requires join with User)
        let userIds: Types.ObjectId[] | undefined;
        if (department) {
            const users = await User.find({
                'jobDetails.department': department,
            }).select('_id');
            userIds = users.map((u) => u._id as Types.ObjectId);
            query.userId = { $in: userIds };
        }

        // Execute query
        const [attendance, total] = await Promise.all([
            Attendance.find(query)
                .populate('userId', 'employeeId personalDetails.firstName personalDetails.lastName jobDetails.department profilePicture')
                .sort({ date: -1, checkIn: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Attendance.countDocuments(query),
        ]);

        const totalPages = Math.ceil(total / limitNum);

        res.status(200).json({
            success: true,
            attendance,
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
 * @desc    Get attendance by employee ID
 * @route   GET /api/attendance/employee/:id
 * @access  Private (Admin/HR)
 */
export const getAttendanceByEmployee = async (
    req: Request<IdParams, object, object, AttendanceQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { month, year, startDate, endDate } = req.query;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid employee ID',
            });
            return;
        }

        // Check if user exists
        const user = await User.findById(id).select('employeeId personalDetails jobDetails');
        if (!user) {
            res.status(404).json({
                success: false,
                message: 'Employee not found',
            });
            return;
        }

        // Date range
        let dateFilter: { startDate: Date; endDate: Date };

        if (startDate && endDate) {
            dateFilter = {
                startDate: getStartOfDay(new Date(startDate)),
                endDate: getEndOfDay(new Date(endDate)),
            };
        } else if (month && year) {
            dateFilter = getMonthDateRange(parseInt(month, 10), parseInt(year, 10));
        } else {
            dateFilter = getCurrentMonthRange();
        }

        const attendance = await Attendance.find({
            userId: id,
            date: { $gte: dateFilter.startDate, $lte: dateFilter.endDate },
        }).sort({ date: -1 });

        // Get stats using model method
        const stats = await Attendance.getAttendanceStats(id, dateFilter.startDate, dateFilter.endDate);

        res.status(200).json({
            success: true,
            employee: {
                id: user._id,
                employeeId: user.employeeId,
                name: `${user.personalDetails.firstName} ${user.personalDetails.lastName}`,
                department: user.jobDetails.department,
            },
            attendance,
            stats,
            dateRange: {
                startDate: dateFilter.startDate,
                endDate: dateFilter.endDate,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Mark attendance manually
 * @route   POST /api/attendance/mark
 * @access  Private (Admin/HR)
 */
export const markAttendance = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { userId, date, status, remarks } = req.body as MarkAttendanceBody;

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

        // Validate date
        const targetDate = new Date(date);
        if (isFutureDate(targetDate)) {
            res.status(400).json({
                success: false,
                message: 'Cannot mark attendance for future dates',
            });
            return;
        }

        const dayStart = getStartOfDay(targetDate);
        const dayEnd = getEndOfDay(targetDate);

        // Check if attendance exists
        let attendance = await Attendance.findOne({
            userId,
            date: { $gte: dayStart, $lte: dayEnd },
        });

        if (attendance) {
            // Update existing
            attendance.status = status;
            if (remarks) attendance.remarks = remarks;
            await attendance.save();

            res.status(200).json({
                success: true,
                message: 'Attendance updated',
                attendance,
            });
        } else {
            // Create new
            attendance = await Attendance.create({
                userId,
                date: dayStart,
                status,
                remarks: remarks || '',
                isLate: false,
            });

            res.status(201).json({
                success: true,
                message: 'Attendance marked',
                attendance,
            });
        }

        // Emit socket event to employee
        try {
            const io = req.app.get('io');
            if (io) {
                io.to(`user_${userId}`).emit('attendance-marked', {
                    userId,
                    date: attendance.date,
                    status: attendance.status,
                    checkIn: attendance.checkIn,
                    checkOut: attendance.checkOut,
                    workHours: attendance.workHours,
                });
                console.log('📡 Emitted event: attendance-marked (manual update)');
            }
        } catch (error) {
            logger.error('Failed to emit socket event', { error });
        }

        logger.info('Attendance marked manually', {
            userId,
            date: formatDateString(dayStart),
            status,
            markedBy: req.user?._id,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update attendance record
 * @route   PUT /api/attendance/:id
 * @access  Private (Admin/HR)
 */
export const updateAttendance = async (
    req: AuthRequest & { params: IdParams },
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { id } = req.params;
        const { status, checkIn, checkOut, remarks } = req.body as UpdateAttendanceBody;

        // Validate ObjectId
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: 'Invalid attendance ID',
            });
            return;
        }

        const attendance = await Attendance.findById(id);
        if (!attendance) {
            res.status(404).json({
                success: false,
                message: 'Attendance record not found',
            });
            return;
        }

        // Update fields
        if (status) attendance.status = status;
        if (remarks !== undefined) attendance.remarks = remarks;

        if (checkIn) {
            attendance.checkIn = new Date(checkIn);
            attendance.isLate = isLateArrival(attendance.checkIn);
        }

        if (checkOut) {
            if (!attendance.checkIn) {
                res.status(400).json({
                    success: false,
                    message: 'Cannot set check-out without check-in',
                });
                return;
            }

            const checkOutDate = new Date(checkOut);
            if (checkOutDate <= attendance.checkIn) {
                res.status(400).json({
                    success: false,
                    message: 'Check-out must be after check-in',
                });
                return;
            }

            attendance.checkOut = checkOutDate;
            attendance.workHours = calculateWorkHours(attendance.checkIn, attendance.checkOut);
        }

        await attendance.save();

        logger.info('Attendance updated', { attendanceId: id, updatedBy: req.user?._id });

        res.status(200).json({
            success: true,
            message: 'Attendance updated',
            attendance,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete attendance record
 * @route   DELETE /api/attendance/:id
 * @access  Private (Admin)
 */
export const deleteAttendance = async (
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
                message: 'Invalid attendance ID',
            });
            return;
        }

        const attendance = await Attendance.findByIdAndDelete(id);

        if (!attendance) {
            res.status(404).json({
                success: false,
                message: 'Attendance record not found',
            });
            return;
        }

        logger.warn('Attendance deleted', { attendanceId: id, deletedBy: req.user?._id });

        res.status(200).json({
            success: true,
            message: 'Attendance record deleted',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get attendance statistics
 * @route   GET /api/attendance/stats
 * @access  Private (Admin/HR)
 */
export const getAttendanceStats = async (
    req: Request<object, object, object, AttendanceQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { month, year, department } = req.query;

        const targetMonth = month ? parseInt(month, 10) : new Date().getMonth() + 1;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();

        const today = getStartOfDay(new Date());
        const todayEnd = getEndOfDay(new Date());

        // Get user filter
        let userFilter: Record<string, unknown> = { isActive: true };
        if (department) {
            userFilter['jobDetails.department'] = department;
        }

        // Get total employees
        const totalEmployees = await User.countDocuments(userFilter);
        const employeeIds = await User.find(userFilter).select('_id');
        const employeeIdList = employeeIds.map((e) => e._id);

        // Today's stats
        const todayAttendance = await Attendance.find({
            userId: { $in: employeeIdList },
            date: { $gte: today, $lte: todayEnd },
        });

        const presentToday = todayAttendance.filter((a) => a.status === 'present').length;
        const absentToday = totalEmployees - todayAttendance.length;
        const onLeaveToday = todayAttendance.filter((a) => a.status === 'leave').length;
        const lateToday = todayAttendance.filter((a) => a.isLate).length;

        // Monthly stats
        const { startDate, endDate } = getMonthDateRange(targetMonth, targetYear);
        const workingDays = getWorkingDaysInMonth(targetMonth, targetYear);

        const monthlyAttendance = await Attendance.aggregate([
            {
                $match: {
                    userId: { $in: employeeIdList },
                    date: { $gte: startDate, $lte: endDate },
                },
            },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                },
            },
        ]);

        const statusCounts: Record<string, number> = {};
        monthlyAttendance.forEach((item) => {
            statusCounts[item._id] = item.count;
        });

        // Department breakdown
        const departmentStats = await Attendance.aggregate([
            {
                $match: {
                    date: { $gte: today, $lte: todayEnd },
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
                    present: {
                        $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                    },
                    absent: {
                        $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] },
                    },
                    total: { $sum: 1 },
                },
            },
        ]);

        res.status(200).json({
            success: true,
            stats: {
                today: {
                    date: formatDate(today),
                    totalEmployees,
                    present: presentToday,
                    absent: absentToday,
                    onLeave: onLeaveToday,
                    late: lateToday,
                    attendanceRate: totalEmployees > 0
                        ? Math.round((presentToday / totalEmployees) * 100)
                        : 0,
                },
                monthly: {
                    month: getMonthName(targetMonth),
                    year: targetYear,
                    workingDays,
                    stats: statusCounts,
                },
                departmentWise: departmentStats,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Export attendance data
 * @route   GET /api/attendance/export
 * @access  Private (Admin/HR)
 */
export const exportAttendance = async (
    req: Request<object, object, object, AttendanceQuery & { format?: string }>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { startDate, endDate, department, format = 'json' } = req.query;

        // Date range (default: current month)
        let dateFilter: { startDate: Date; endDate: Date };

        if (startDate && endDate) {
            dateFilter = {
                startDate: getStartOfDay(new Date(startDate)),
                endDate: getEndOfDay(new Date(endDate)),
            };
        } else {
            dateFilter = getCurrentMonthRange();
        }

        // Build query
        const query: Record<string, unknown> = {
            date: { $gte: dateFilter.startDate, $lte: dateFilter.endDate },
        };

        // Filter by department
        if (department) {
            const users = await User.find({ 'jobDetails.department': department }).select('_id');
            query.userId = { $in: users.map((u) => u._id) };
        }

        // Get attendance data
        const attendance = await Attendance.find(query)
            .populate('userId', 'employeeId personalDetails.firstName personalDetails.lastName email jobDetails.department')
            .sort({ date: -1 })
            .lean();

        // Format data for export
        const exportData = attendance.map((record) => {
            const user = record.userId as unknown as {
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
                date: formatDateString(record.date),
                checkIn: record.checkIn ? new Date(record.checkIn).toLocaleTimeString() : '',
                checkOut: record.checkOut ? new Date(record.checkOut).toLocaleTimeString() : '',
                workHours: record.workHours || 0,
                status: record.status,
                isLate: record.isLate ? 'Yes' : 'No',
                remarks: record.remarks || '',
            };
        });

        if (format === 'csv') {
            // Generate CSV
            const headers = Object.keys(exportData[0] || {}).join(',');
            const rows = exportData.map((row) => Object.values(row).join(','));
            const csv = [headers, ...rows].join('\n');

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=attendance-${formatDateString(new Date())}.csv`);
            res.send(csv);
        } else {
            res.status(200).json({
                success: true,
                count: exportData.length,
                dateRange: {
                    startDate: dateFilter.startDate,
                    endDate: dateFilter.endDate,
                },
                data: exportData,
            });
        }
    } catch (error) {
        next(error);
    }
};

export default {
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
};
