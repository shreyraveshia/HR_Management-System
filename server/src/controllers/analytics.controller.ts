/**
 * Analytics Controller
 * 
 * Handles dashboard analytics and reporting:
 * - Dashboard stats
 * - Attendance trends
 * - Leave summaries
 * - Payroll insights
 * - Department statistics
 */

import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import User from '../models/User.model';
import Attendance from '../models/Attendance.model';
import Leave from '../models/Leave.model';
import Salary from '../models/Salary.model';
import { logger } from '../middlewares/logger.middleware';
import {
    getStartOfDay,
    getEndOfDay,
    getMonthDateRange,
    getWorkingDaysInMonth,
    formatDateString,
    getMonthName,
} from '../utils/dateHelpers';
import { formatCurrency } from '../utils/salaryHelpers';

// =====================================
// INTERFACES
// =====================================

interface AnalyticsQuery {
    startDate?: string;
    endDate?: string;
    month?: string;
    year?: string;
    department?: string;
    reportType?: string;
    format?: string;
}

// =====================================
// DASHBOARD STATS
// =====================================

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/analytics/dashboard
 * @access  Private (Admin/HR)
 */
export const getDashboardStats = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const today = getStartOfDay(new Date());
        const todayEnd = getEndOfDay(new Date());

        // Get total employees
        const totalEmployees = await User.countDocuments({ isActive: true });
        const employeeIds = await User.find({ isActive: true }).select('_id');
        const employeeIdList = employeeIds.map((e) => e._id);

        // Today's attendance
        const todayAttendance = await Attendance.find({
            userId: { $in: employeeIdList },
            date: { $gte: today, $lte: todayEnd },
        });

        const presentToday = todayAttendance.filter((a) =>
            a.status === 'present' || a.checkIn
        ).length;
        const onLeaveToday = todayAttendance.filter((a) => a.status === 'leave').length;
        const lateArrivals = todayAttendance.filter((a) => a.isLate).length;
        const absentToday = totalEmployees - presentToday - onLeaveToday;

        // Pending leave requests
        const pendingLeaves = await Leave.countDocuments({ status: 'pending' });

        // New employees this month
        const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        const newEmployeesThisMonth = await User.countDocuments({
            createdAt: { $gte: monthStart },
        });

        // Department breakdown
        const departmentBreakdown = await User.aggregate([
            { $match: { isActive: true } },
            {
                $group: {
                    _id: '$jobDetails.department',
                    count: { $sum: 1 },
                },
            },
            { $sort: { count: -1 } },
        ]);

        res.status(200).json({
            success: true,
            stats: {
                totalEmployees,
                presentToday,
                absentToday,
                onLeaveToday,
                lateArrivals,
                pendingLeaves,
                newEmployeesThisMonth,
                attendanceRate: totalEmployees > 0
                    ? Math.round((presentToday / totalEmployees) * 100)
                    : 0,
            },
            departmentBreakdown,
            lastUpdated: new Date().toISOString(),
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// ATTENDANCE TRENDS
// =====================================

/**
 * @desc    Get attendance trends
 * @route   GET /api/analytics/attendance-trends
 * @access  Private (Admin/HR)
 */
export const getAttendanceTrends = async (
    req: Request<object, object, object, AnalyticsQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { startDate, endDate, department } = req.query;

        // Default to last 30 days
        const end = endDate ? getEndOfDay(new Date(endDate)) : getEndOfDay(new Date());
        const start = startDate
            ? getStartOfDay(new Date(startDate))
            : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

        // Get user filter
        let userFilter: Types.ObjectId[] | undefined;
        if (department) {
            const users = await User.find({
                'jobDetails.department': department,
                isActive: true,
            }).select('_id');
            userFilter = users.map((u) => u._id as Types.ObjectId);
        }

        // Get total employees in scope
        const totalEmployees = userFilter
            ? userFilter.length
            : await User.countDocuments({ isActive: true });

        // Aggregate attendance by date
        const matchQuery: Record<string, unknown> = {
            date: { $gte: start, $lte: end },
        };
        if (userFilter) {
            matchQuery.userId = { $in: userFilter };
        }

        const trends = await Attendance.aggregate([
            { $match: matchQuery },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
                    presentCount: {
                        $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                    },
                    absentCount: {
                        $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] },
                    },
                    leaveCount: {
                        $sum: { $cond: [{ $eq: ['$status', 'leave'] }, 1, 0] },
                    },
                    lateCount: {
                        $sum: { $cond: ['$isLate', 1, 0] },
                    },
                    avgWorkHours: { $avg: '$workHours' },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        // Format for chart
        const formattedTrends = trends.map((t) => ({
            date: t._id,
            presentCount: t.presentCount,
            absentCount: Math.max(0, totalEmployees - t.presentCount - t.leaveCount),
            leaveCount: t.leaveCount,
            lateCount: t.lateCount,
            rate: Math.round((t.presentCount / totalEmployees) * 100),
            avgWorkHours: Math.round((t.avgWorkHours || 0) * 10) / 10,
        }));

        res.status(200).json({
            success: true,
            totalEmployees,
            dateRange: { start, end },
            trends: formattedTrends,
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// LEAVE SUMMARY
// =====================================

/**
 * @desc    Get leave summary
 * @route   GET /api/analytics/leave-summary
 * @access  Private (Admin/HR)
 */
export const getLeaveSummary = async (
    req: Request<object, object, object, AnalyticsQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { month, year } = req.query;

        const targetMonth = month ? parseInt(month, 10) : new Date().getMonth() + 1;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();
        const { startDate, endDate } = getMonthDateRange(targetMonth, targetYear);

        // Leave by type
        const byType = await Leave.aggregate([
            {
                $match: {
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
        ]);

        // Approval stats
        const approvalStats = await Leave.aggregate([
            {
                $match: {
                    startDate: { $gte: startDate, $lte: endDate },
                },
            },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                },
            },
        ]);

        // Department-wise
        const byDepartment = await Leave.aggregate([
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
                    count: { $sum: 1 },
                    totalDays: { $sum: '$totalDays' },
                },
            },
            { $sort: { totalDays: -1 } },
        ]);

        // Top leave takers
        const topLeaveTakers = await Leave.aggregate([
            {
                $match: {
                    startDate: { $gte: startDate, $lte: endDate },
                    status: 'approved',
                },
            },
            {
                $group: {
                    _id: '$userId',
                    totalDays: { $sum: '$totalDays' },
                    leaveCount: { $sum: 1 },
                },
            },
            { $sort: { totalDays: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user',
                },
            },
            { $unwind: '$user' },
            {
                $project: {
                    _id: 1,
                    totalDays: 1,
                    leaveCount: 1,
                    name: {
                        $concat: ['$user.personalDetails.firstName', ' ', '$user.personalDetails.lastName'],
                    },
                    employeeId: '$user.employeeId',
                    department: '$user.jobDetails.department',
                },
            },
        ]);

        res.status(200).json({
            success: true,
            month: getMonthName(targetMonth),
            year: targetYear,
            summary: {
                byType,
                approvalStats,
                byDepartment,
                topLeaveTakers,
            },
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// DEPARTMENT STATS
// =====================================

/**
 * @desc    Get department statistics
 * @route   GET /api/analytics/department-stats
 * @access  Private (Admin/HR)
 */
export const getDepartmentStats = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const currentMonth = new Date().getMonth() + 1;
        const currentYear = new Date().getFullYear();
        const { startDate, endDate } = getMonthDateRange(currentMonth, currentYear);

        // Department employee count
        const departments = await User.aggregate([
            { $match: { isActive: true } },
            {
                $group: {
                    _id: '$jobDetails.department',
                    employeeCount: { $sum: 1 },
                    employees: { $push: '$_id' },
                },
            },
        ]);

        // Get stats for each department
        const departmentStats = await Promise.all(
            departments.map(async (dept) => {
                // Attendance rate
                const attendanceRecords = await Attendance.countDocuments({
                    userId: { $in: dept.employees },
                    date: { $gte: startDate, $lte: endDate },
                    status: 'present',
                });

                const workingDays = getWorkingDaysInMonth(currentMonth, currentYear);
                const expectedAttendance = dept.employeeCount * workingDays;
                const attendanceRate = expectedAttendance > 0
                    ? Math.round((attendanceRecords / expectedAttendance) * 100)
                    : 0;

                // Leave count
                const leavesTaken = await Leave.aggregate([
                    {
                        $match: {
                            userId: { $in: dept.employees },
                            startDate: { $gte: startDate, $lte: endDate },
                            status: 'approved',
                        },
                    },
                    {
                        $group: {
                            _id: null,
                            totalDays: { $sum: '$totalDays' },
                        },
                    },
                ]);

                // Average salary
                const salaryStats = await Salary.aggregate([
                    {
                        $match: {
                            userId: { $in: dept.employees },
                            month: currentMonth,
                            year: currentYear,
                        },
                    },
                    {
                        $group: {
                            _id: null,
                            avgSalary: { $avg: '$netSalary' },
                            totalPayroll: { $sum: '$netSalary' },
                        },
                    },
                ]);

                return {
                    department: dept._id || 'Unassigned',
                    employeeCount: dept.employeeCount,
                    attendanceRate,
                    leavesTaken: leavesTaken[0]?.totalDays || 0,
                    avgSalary: Math.round(salaryStats[0]?.avgSalary || 0),
                    totalPayroll: salaryStats[0]?.totalPayroll || 0,
                };
            })
        );

        res.status(200).json({
            success: true,
            month: getMonthName(currentMonth),
            year: currentYear,
            departmentStats: departmentStats.sort((a, b) => b.employeeCount - a.employeeCount),
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// EMPLOYEE GROWTH
// =====================================

/**
 * @desc    Get employee growth trends
 * @route   GET /api/analytics/employee-growth
 * @access  Private (Admin/HR)
 */
export const getEmployeeGrowth = async (
    req: Request<object, object, object, AnalyticsQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { year } = req.query;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();

        // Get month-wise employee count
        const growth = await User.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: new Date(targetYear, 0, 1),
                        $lte: new Date(targetYear, 11, 31),
                    },
                },
            },
            {
                $group: {
                    _id: { $month: '$createdAt' },
                    newHires: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        // Get total employees at start of year
        const startOfYear = await User.countDocuments({
            createdAt: { $lt: new Date(targetYear, 0, 1) },
            isActive: true,
        });

        // Calculate cumulative count
        let runningTotal = startOfYear;
        const monthlyGrowth = [];

        for (let month = 1; month <= 12; month++) {
            const monthData = growth.find((g) => g._id === month);
            const newHires = monthData?.newHires || 0;
            runningTotal += newHires;

            monthlyGrowth.push({
                month: getMonthName(month),
                monthNum: month,
                newHires,
                totalEmployees: runningTotal,
            });
        }

        res.status(200).json({
            success: true,
            year: targetYear,
            startingCount: startOfYear,
            currentCount: runningTotal,
            netGrowth: runningTotal - startOfYear,
            growth: monthlyGrowth,
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// PAYROLL INSIGHTS
// =====================================

/**
 * @desc    Get payroll insights
 * @route   GET /api/analytics/payroll-insights
 * @access  Private (Admin/HR)
 */
export const getPayrollInsights = async (
    req: Request<object, object, object, AnalyticsQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { year } = req.query;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();

        // Monthly payroll
        const monthlyPayroll = await Salary.aggregate([
            { $match: { year: targetYear } },
            {
                $group: {
                    _id: '$month',
                    totalGross: { $sum: '$grossSalary' },
                    totalNet: { $sum: '$netSalary' },
                    employeeCount: { $sum: 1 },
                    avgSalary: { $avg: '$netSalary' },
                    pendingCount: {
                        $sum: { $cond: [{ $ne: ['$paymentStatus', 'paid'] }, 1, 0] },
                    },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        // Department-wise payroll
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
                    employeeCount: { $addToSet: '$userId' },
                },
            },
            {
                $project: {
                    department: '$_id',
                    totalPayroll: 1,
                    avgSalary: { $round: ['$avgSalary', 0] },
                    employeeCount: { $size: '$employeeCount' },
                },
            },
            { $sort: { totalPayroll: -1 } },
        ]);

        // Overall stats
        const overallStats = await Salary.aggregate([
            { $match: { year: targetYear } },
            {
                $group: {
                    _id: null,
                    totalPayroll: { $sum: '$netSalary' },
                    totalGross: { $sum: '$grossSalary' },
                    avgSalary: { $avg: '$netSalary' },
                    maxSalary: { $max: '$netSalary' },
                    minSalary: { $min: '$netSalary' },
                    pendingPayments: {
                        $sum: { $cond: [{ $ne: ['$paymentStatus', 'paid'] }, '$netSalary', 0] },
                    },
                },
            },
        ]);

        const stats = overallStats[0] || {
            totalPayroll: 0,
            totalGross: 0,
            avgSalary: 0,
            maxSalary: 0,
            minSalary: 0,
            pendingPayments: 0,
        };

        res.status(200).json({
            success: true,
            year: targetYear,
            insights: {
                totalPayroll: formatCurrency(stats.totalPayroll),
                totalGross: formatCurrency(stats.totalGross),
                avgSalary: formatCurrency(Math.round(stats.avgSalary)),
                salaryRange: {
                    min: formatCurrency(stats.minSalary),
                    max: formatCurrency(stats.maxSalary),
                },
                pendingPayments: formatCurrency(stats.pendingPayments),
            },
            monthlyBreakdown: monthlyPayroll.map((m) => ({
                month: getMonthName(m._id),
                monthNum: m._id,
                totalGross: m.totalGross,
                totalNet: m.totalNet,
                avgSalary: Math.round(m.avgSalary),
                employeeCount: m.employeeCount,
                pendingCount: m.pendingCount,
            })),
            departmentBreakdown: departmentPayroll,
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// ATTENDANCE HEATMAP
// =====================================

/**
 * @desc    Get attendance heatmap data
 * @route   GET /api/analytics/attendance-heatmap
 * @access  Private (Admin/HR)
 */
export const getAttendanceHeatmap = async (
    req: Request<object, object, object, AnalyticsQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { month, year } = req.query;

        const targetMonth = month ? parseInt(month, 10) : new Date().getMonth() + 1;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();
        const { startDate, endDate } = getMonthDateRange(targetMonth, targetYear);

        const totalEmployees = await User.countDocuments({ isActive: true });

        // Get daily attendance counts
        const dailyAttendance = await Attendance.aggregate([
            {
                $match: {
                    date: { $gte: startDate, $lte: endDate },
                },
            },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
                    presentCount: {
                        $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                    },
                    totalRecords: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        // Format for heatmap (value 0-4 for intensity)
        const heatmap = dailyAttendance.map((day) => {
            const rate = totalEmployees > 0
                ? (day.presentCount / totalEmployees) * 100
                : 0;

            let value = 0;
            if (rate >= 90) value = 4;
            else if (rate >= 75) value = 3;
            else if (rate >= 50) value = 2;
            else if (rate > 0) value = 1;

            return {
                date: day._id,
                presentCount: day.presentCount,
                rate: Math.round(rate),
                value,
            };
        });

        res.status(200).json({
            success: true,
            month: getMonthName(targetMonth),
            year: targetYear,
            totalEmployees,
            heatmap,
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// TOP PERFORMERS
// =====================================

/**
 * @desc    Get top performers
 * @route   GET /api/analytics/top-performers
 * @access  Private (Admin/HR)
 */
export const getTopPerformers = async (
    req: Request<object, object, object, AnalyticsQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { month, year } = req.query;

        const targetMonth = month ? parseInt(month, 10) : new Date().getMonth() + 1;
        const targetYear = year ? parseInt(year, 10) : new Date().getFullYear();
        const { startDate, endDate } = getMonthDateRange(targetMonth, targetYear);
        const workingDays = getWorkingDaysInMonth(targetMonth, targetYear);

        // Get attendance stats per employee
        const attendanceStats = await Attendance.aggregate([
            {
                $match: {
                    date: { $gte: startDate, $lte: endDate },
                },
            },
            {
                $group: {
                    _id: '$userId',
                    presentDays: {
                        $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                    },
                    lateDays: { $sum: { $cond: ['$isLate', 1, 0] } },
                    avgWorkHours: { $avg: '$workHours' },
                },
            },
        ]);

        // Get leave stats
        const leaveStats = await Leave.aggregate([
            {
                $match: {
                    startDate: { $gte: startDate, $lte: endDate },
                    status: 'approved',
                },
            },
            {
                $group: {
                    _id: '$userId',
                    leaveDays: { $sum: '$totalDays' },
                },
            },
        ]);

        // Combine and calculate scores
        const employees = await User.find({ isActive: true })
            .select('_id employeeId personalDetails jobDetails profilePicture')
            .lean();

        const performers = employees.map((emp) => {
            const attendance = attendanceStats.find(
                (a) => a._id.toString() === emp._id.toString()
            );
            const leaves = leaveStats.find(
                (l) => l._id.toString() === emp._id.toString()
            );

            const presentDays = attendance?.presentDays || 0;
            const lateDays = attendance?.lateDays || 0;
            const leaveDays = leaves?.leaveDays || 0;
            const avgWorkHours = attendance?.avgWorkHours || 0;

            // Calculate performance score (out of 100)
            const attendanceScore = (presentDays / workingDays) * 40; // 40% weight
            const punctualityScore = ((presentDays - lateDays) / Math.max(1, presentDays)) * 30; // 30% weight
            const workHoursScore = Math.min(avgWorkHours / 8, 1) * 20; // 20% weight
            const leaveScore = Math.max(0, (1 - leaveDays / 5)) * 10; // 10% weight

            const totalScore = Math.round(
                attendanceScore + punctualityScore + workHoursScore + leaveScore
            );

            return {
                id: emp._id,
                employeeId: emp.employeeId,
                name: `${emp.personalDetails.firstName} ${emp.personalDetails.lastName}`,
                department: emp.jobDetails.department,
                designation: emp.jobDetails.designation,
                profilePicture: emp.profilePicture,
                stats: {
                    presentDays,
                    lateDays,
                    leaveDays,
                    avgWorkHours: Math.round(avgWorkHours * 10) / 10,
                    attendanceRate: Math.round((presentDays / workingDays) * 100),
                },
                score: totalScore,
            };
        });

        // Sort by score and get top 10
        const top10 = performers
            .filter((p) => p.stats.presentDays > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);

        res.status(200).json({
            success: true,
            month: getMonthName(targetMonth),
            year: targetYear,
            workingDays,
            performers: top10,
        });
    } catch (error) {
        next(error);
    }
};

// =====================================
// EXPORT REPORT
// =====================================

/**
 * @desc    Export analytics report
 * @route   GET /api/analytics/export
 * @access  Private (Admin/HR)
 */
export const exportAnalyticsReport = async (
    req: Request<object, object, object, AnalyticsQuery>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { reportType, startDate, endDate, format = 'json' } = req.query;

        const end = endDate ? getEndOfDay(new Date(endDate)) : getEndOfDay(new Date());
        const start = startDate
            ? getStartOfDay(new Date(startDate))
            : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

        let reportData: Record<string, unknown> = {};

        switch (reportType) {
            case 'attendance':
                reportData = await generateAttendanceReport(start, end);
                break;
            case 'leave':
                reportData = await generateLeaveReport(start, end);
                break;
            case 'payroll':
                reportData = await generatePayrollReport(start, end);
                break;
            default:
                // Comprehensive report
                reportData = {
                    attendance: await generateAttendanceReport(start, end),
                    leave: await generateLeaveReport(start, end),
                    payroll: await generatePayrollReport(start, end),
                };
        }

        if (format === 'csv') {
            // Flatten data for CSV
            const flatData = flattenReportData(reportData);
            const headers = Object.keys(flatData[0] || {}).join(',');
            const rows = flatData.map((row) => Object.values(row).join(','));
            const csv = [headers, ...rows].join('\n');

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader(
                'Content-Disposition',
                `attachment; filename=analytics-report-${formatDateString(new Date())}.csv`
            );
            res.send(csv);
        } else {
            res.status(200).json({
                success: true,
                dateRange: { start, end },
                reportType: reportType || 'comprehensive',
                data: reportData,
                generatedAt: new Date().toISOString(),
            });
        }
    } catch (error) {
        next(error);
    }
};

// Helper functions for report generation
async function generateAttendanceReport(start: Date, end: Date) {
    return Attendance.aggregate([
        { $match: { date: { $gte: start, $lte: end } } },
        {
            $group: {
                _id: null,
                totalRecords: { $sum: 1 },
                presentDays: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
                absentDays: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
                leaveDays: { $sum: { $cond: [{ $eq: ['$status', 'leave'] }, 1, 0] } },
                lateDays: { $sum: { $cond: ['$isLate', 1, 0] } },
                avgWorkHours: { $avg: '$workHours' },
            },
        },
    ]);
}

async function generateLeaveReport(start: Date, end: Date) {
    return Leave.aggregate([
        { $match: { startDate: { $gte: start, $lte: end } } },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalDays: { $sum: '$totalDays' },
            },
        },
    ]);
}

async function generatePayrollReport(start: Date, end: Date) {
    const month = start.getMonth() + 1;
    const year = start.getFullYear();

    return Salary.aggregate([
        { $match: { month, year } },
        {
            $group: {
                _id: null,
                totalGross: { $sum: '$grossSalary' },
                totalNet: { $sum: '$netSalary' },
                employeeCount: { $sum: 1 },
                paidCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, 1, 0] } },
            },
        },
    ]);
}

function flattenReportData(data: Record<string, unknown>): Record<string, unknown>[] {
    // Simple flattening - customize based on needs
    const flat: Record<string, unknown>[] = [];

    for (const [key, value] of Object.entries(data)) {
        if (Array.isArray(value)) {
            value.forEach((item) => {
                flat.push({ category: key, ...item });
            });
        }
    }

    return flat.length > 0 ? flat : [data];
}

export default {
    getDashboardStats,
    getAttendanceTrends,
    getLeaveSummary,
    getDepartmentStats,
    getEmployeeGrowth,
    getPayrollInsights,
    getAttendanceHeatmap,
    getTopPerformers,
    exportAnalyticsReport,
};
