/**
 * Leave Helper Utilities
 * 
 * Utility functions for leave management:
 * - Leave days calculation
 * - Leave balance management
 * - Conflict detection
 */

import { Types } from 'mongoose';
import User from '../models/User.model';
import Leave from '../models/Leave.model';
import { isWeekend, getStartOfDay } from './dateHelpers';

// =====================================
// INTERFACES
// =====================================

export interface LeaveBalance {
    paid: number;
    sick: number;
    casual: number;
    unpaid: number;
}

export type LeaveType = 'paid' | 'sick' | 'casual' | 'unpaid' | 'maternity' | 'paternity' | 'bereavement' | 'compensatory';

// =====================================
// LEAVE DAYS CALCULATION
// =====================================

/**
 * Calculate working days between two dates (excluding weekends)
 */
export const calculateLeaveDays = (startDate: Date, endDate: Date): number => {
    let workingDays = 0;
    const current = new Date(getStartOfDay(startDate));
    const end = getStartOfDay(endDate);

    while (current <= end) {
        if (!isWeekend(current)) {
            workingDays++;
        }
        current.setDate(current.getDate() + 1);
    }

    return workingDays;
};

/**
 * Get array of leave dates (working days only)
 */
export const getLeaveDatesArray = (startDate: Date, endDate: Date): Date[] => {
    const dates: Date[] = [];
    const current = new Date(getStartOfDay(startDate));
    const end = getStartOfDay(endDate);

    while (current <= end) {
        if (!isWeekend(current)) {
            dates.push(new Date(current));
        }
        current.setDate(current.getDate() + 1);
    }

    return dates;
};

// =====================================
// LEAVE CONFLICT DETECTION
// =====================================

/**
 * Check if leave dates overlap with existing leaves
 */
export const checkLeaveConflict = async (
    userId: string | Types.ObjectId,
    startDate: Date,
    endDate: Date,
    excludeLeaveId?: string
): Promise<{ hasConflict: boolean; conflictingLeave?: unknown }> => {
    const query: Record<string, unknown> = {
        userId: new Types.ObjectId(userId.toString()),
        status: { $in: ['pending', 'approved'] },
        $or: [
            // New leave starts during existing leave
            { startDate: { $lte: endDate }, endDate: { $gte: startDate } },
        ],
    };

    // Exclude current leave when updating
    if (excludeLeaveId) {
        query._id = { $ne: new Types.ObjectId(excludeLeaveId) };
    }

    const conflictingLeave = await Leave.findOne(query)
        .select('startDate endDate leaveType status')
        .lean();

    return {
        hasConflict: !!conflictingLeave,
        conflictingLeave,
    };
};

// =====================================
// LEAVE BALANCE MANAGEMENT
// =====================================

/**
 * Get user's current leave balance
 */
export const getLeaveBalance = async (
    userId: string | Types.ObjectId
): Promise<LeaveBalance | null> => {
    const user = await User.findById(userId).select('leaveBalance');

    if (!user) {
        return null;
    }

    return {
        paid: user.leaveBalance.paid,
        sick: user.leaveBalance.sick,
        casual: user.leaveBalance.casual,
        unpaid: user.leaveBalance.unpaid,
    };
};

/**
 * Validate if user has sufficient leave balance
 */
export const validateLeaveBalance = async (
    userId: string | Types.ObjectId,
    leaveType: LeaveType,
    days: number
): Promise<{ valid: boolean; available: number; message?: string }> => {
    // Unpaid and special leaves don't require balance check
    if (['unpaid', 'maternity', 'paternity', 'bereavement', 'compensatory'].includes(leaveType)) {
        return { valid: true, available: 999 };
    }

    const balance = await getLeaveBalance(userId);

    if (!balance) {
        return { valid: false, available: 0, message: 'User not found' };
    }

    const available = balance[leaveType as keyof LeaveBalance] || 0;

    if (available < days) {
        return {
            valid: false,
            available,
            message: `Insufficient ${leaveType} leave balance. Available: ${available}, Requested: ${days}`,
        };
    }

    return { valid: true, available };
};

/**
 * Update user's leave balance
 * @param operation 'deduct' or 'restore'
 */
export const updateLeaveBalance = async (
    userId: string | Types.ObjectId,
    leaveType: LeaveType,
    days: number,
    operation: 'deduct' | 'restore'
): Promise<{ success: boolean; newBalance?: LeaveBalance; message?: string }> => {
    // Skip for special leave types
    if (['unpaid', 'maternity', 'paternity', 'bereavement', 'compensatory'].includes(leaveType)) {
        const balance = await getLeaveBalance(userId);
        return { success: true, newBalance: balance || undefined };
    }

    const balanceField = `leaveBalance.${leaveType}`;
    const updateAmount = operation === 'deduct' ? -days : days;

    try {
        const user = await User.findByIdAndUpdate(
            userId,
            { $inc: { [balanceField]: updateAmount } },
            { new: true }
        ).select('leaveBalance');

        if (!user) {
            return { success: false, message: 'User not found' };
        }

        return {
            success: true,
            newBalance: {
                paid: user.leaveBalance.paid,
                sick: user.leaveBalance.sick,
                casual: user.leaveBalance.casual,
                unpaid: user.leaveBalance.unpaid,
            },
        };
    } catch (error) {
        return { success: false, message: 'Failed to update leave balance' };
    }
};

// =====================================
// LEAVE VALIDATION
// =====================================

/**
 * Validate leave request
 */
export const validateLeaveRequest = (
    startDate: Date,
    endDate: Date,
    leaveType: LeaveType,
    reason: string,
    totalDays: number
): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];
    const today = getStartOfDay(new Date());

    // Start date must be today or in future
    if (startDate < today) {
        errors.push('Leave cannot be applied for past dates');
    }

    // End date must be >= start date
    if (endDate < startDate) {
        errors.push('End date must be on or after start date');
    }

    // Maximum 30 days at once
    if (totalDays > 30) {
        errors.push('Cannot apply for more than 30 days at once');
    }

    // Reason must be at least 10 characters
    if (!reason || reason.trim().length < 10) {
        errors.push('Reason must be at least 10 characters');
    }

    // Sick leave > 3 days requires medical certificate (warning only)
    if (leaveType === 'sick' && totalDays > 3) {
        // This is a warning, not an error - will be handled in controller
    }

    return {
        valid: errors.length === 0,
        errors,
    };
};

/**
 * Check if medical certificate is required
 */
export const isMedicalCertificateRequired = (
    leaveType: LeaveType,
    totalDays: number
): boolean => {
    return leaveType === 'sick' && totalDays > 3;
};

// =====================================
// LEAVE STATUS HELPERS
// =====================================

/**
 * Get leave status label
 */
export const getLeaveStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
        pending: 'Pending Approval',
        approved: 'Approved',
        rejected: 'Rejected',
        cancelled: 'Cancelled',
    };
    return labels[status] || status;
};

/**
 * Get leave type label
 */
export const getLeaveTypeLabel = (type: LeaveType): string => {
    const labels: Record<string, string> = {
        paid: 'Paid Leave',
        sick: 'Sick Leave',
        casual: 'Casual Leave',
        unpaid: 'Unpaid Leave',
        maternity: 'Maternity Leave',
        paternity: 'Paternity Leave',
        bereavement: 'Bereavement Leave',
        compensatory: 'Compensatory Off',
    };
    return labels[type] || type;
};

export default {
    calculateLeaveDays,
    getLeaveDatesArray,
    checkLeaveConflict,
    getLeaveBalance,
    validateLeaveBalance,
    updateLeaveBalance,
    validateLeaveRequest,
    isMedicalCertificateRequired,
    getLeaveStatusLabel,
    getLeaveTypeLabel,
};
