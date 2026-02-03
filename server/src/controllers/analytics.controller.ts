/**
 * Analytics Controller
 * 
 * Aggregates data for Admin Dashboard
 */

import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import User from '../models/User.model';
import Attendance from '../models/Attendance.model';
import Leave from '../models/Leave.model';
import Salary from '../models/Salary.model';
import catchAsync from '../utils/catchAsync';
import AppError from '../utils/appError';

/**
 * Get Dashboard Quick Stats
 * - Total Employees
 * - Present Today
 * - On Leave Today
 * - Pending Leave Requests
 */
export const getDashboardStats = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // parallel queries for performance
    const [
        totalEmployees,
        attendanceToday,
        leavesToday,
        pendingLeaves
    ] = await Promise.all([
        User.countDocuments({ role: { $ne: 'admin' }, isVerified: true }),
        Attendance.countDocuments({
            date: { $gte: today, $lt: tomorrow },
            status: { $in: ['present', 'half-day'] }
        }),
        Leave.countDocuments({
            status: 'approved',
            startDate: { $lte: today },
            endDate: { $gte: today }
        }),
        Leave.countDocuments({ status: 'pending' })
    ]);

    // Calculate Absent (approx)
    const absentToday = totalEmployees - attendanceToday - leavesToday;

    res.status(200).json({
        status: 'success',
        data: {
            totalEmployees,
            attendanceToday,
            leavesToday,
            pendingLeaves,
            absentToday: Math.max(0, absentToday)
        }
    });
});

/**
 * Get Attendance Trends (Last 6 Months)
 * Returns monthly average attendance percentage
 */
export const getAttendanceTrends = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1); // Start of month

    const stats = await Attendance.aggregate([
        {
            $match: {
                date: { $gte: sixMonthsAgo }
            }
        },
        {
            $group: {
                _id: {
                    month: { $month: "$date" },
                    year: { $year: "$date" }
                },
                totalRecords: { $sum: 1 },
                presentCount: {
                    $sum: {
                        $cond: [{ $in: ["$status", ["present", "half-day"]] }, 1, 0]
                    }
                }
            }
        },
        {
            $sort: { "_id.year": 1, "_id.month": 1 }
        },
        {
            $project: {
                month: "$_id.month",
                year: "$_id.year",
                attendancePercentage: {
                    $multiply: [
                        { $divide: ["$presentCount", "$totalRecords"] },
                        100
                    ]
                }
            }
        }
    ]);

    // Format for frontend (e.g., "Jan 2024")
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedStats = stats.map(s => ({
        name: `${months[s.month - 1]} ${s.year}`,
        percentage: Math.round(s.attendancePercentage * 10) / 10
    }));

    res.status(200).json({
        status: 'success',
        data: formattedStats
    });
});

/**
 * Get Salary Distribution by Department
 * Returns total payroll cost per department
 */
export const getSalaryDistribution = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    // Get stats for current year (or all time active employees?)
    // Usually distribution is Current Month Payroll or Average
    // Let's do: Latest processed salaries (group by Department)

    // Join Salary with User to get Department
    const distribution = await Salary.aggregate([
        {
            $lookup: {
                from: "users",
                localField: "userId",
                foreignField: "_id",
                as: "user"
            }
        },
        {
            $unwind: "$user"
        },
        // Consider only latest month or specific month? 
        // Let's aggregate ALL TIME average or Current Month?
        // Let's do: Aggregation by Department for the LATEST available month in system
        {
            $sort: { year: -1, month: -1 }
        },
        // We might want to filter by specific month/year if passed in query, but for dashboard generic pie chart:
        // Group by department directly
        {
            $group: {
                _id: "$user.jobDetails.department",
                totalAmount: { $sum: "$netSalary" },
                count: { $sum: 1 }
            }
        },
        {
            $project: {
                name: "$_id",
                value: "$totalAmount",
                count: "$count"
            }
        },
        {
            $sort: { value: -1 }
        }
    ]);

    res.status(200).json({
        status: 'success',
        data: distribution
    });
});

/**
 * Get Leave Stats
 * Returns breakdown of leave types (Paid vs Sick vs Casual)
 */
export const getLeaveStats = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1);

    const stats = await Leave.aggregate([
        {
            $match: {
                status: 'approved',
                startDate: { $gte: startOfYear }
            }
        },
        {
            $group: {
                _id: "$leaveType",
                value: { $sum: "$totalDays" }
            }
        },
        {
            $project: {
                name: { $toUpper: "$_id" }, // e.g. PAID
                value: 1
            }
        }
    ]);

    res.status(200).json({
        status: 'success',
        data: stats
    });
});
