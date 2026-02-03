/**
 * Leave Types
 * 
 * Type definitions for leave management
 */

import type { User } from './user.types';

// =====================================
// LEAVE INTERFACE
// =====================================

export interface Leave {
    _id: string;
    userId: string | User;
    leaveType: LeaveType;
    startDate: Date | string;
    endDate: Date | string;
    totalDays: number;
    reason: string;
    status: LeaveStatus;
    appliedOn: Date | string;
    reviewedOn?: Date | string;
    reviewedBy?: string | User;
    adminComments?: string;
    attachments?: string[];
    isHalfDay?: boolean;
    halfDayType?: 'first-half' | 'second-half';
    createdAt: Date | string;
    updatedAt: Date | string;
}

export type LeaveType =
    | 'paid'
    | 'sick'
    | 'casual'
    | 'unpaid'
    | 'maternity'
    | 'paternity'
    | 'bereavement'
    | 'compensatory';

export type LeaveStatus =
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'cancelled';

// =====================================
// LEAVE APPLICATION
// =====================================

export interface ApplyLeaveData {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    isHalfDay?: boolean;
    halfDayType?: 'first-half' | 'second-half';
    attachments?: File[];
}

export interface LeaveActionData {
    comments?: string;
}

// =====================================
// QUERY PARAMS
// =====================================

export interface LeaveQueryParams {
    page?: number;
    limit?: number;
    status?: LeaveStatus;
    leaveType?: LeaveType;
    userId?: string;
    startDate?: string;
    endDate?: string;
    department?: string;
}

// =====================================
// LEAVE BALANCE
// =====================================

export interface LeaveBalance {
    leaveType: LeaveType;
    total: number;
    used: number;
    pending: number;
    available: number;
}

export interface UserLeaveBalance {
    userId: string;
    year: number;
    balances: LeaveBalance[];
    lastUpdated: Date | string;
}

// =====================================
// LEAVE STATISTICS
// =====================================

export interface LeaveStats {
    totalApplied: number;
    totalApproved: number;
    totalRejected: number;
    totalPending: number;
    totalDaysTaken: number;
    byType: Record<LeaveType, number>;
}

export interface LeaveSummary {
    byType: Array<{
        _id: LeaveType;
        count: number;
        totalDays: number;
    }>;
    approvalStats: Array<{
        _id: LeaveStatus;
        count: number;
    }>;
    byDepartment: Array<{
        _id: string;
        count: number;
        totalDays: number;
    }>;
    topLeaveTakers: Array<{
        _id: string;
        name: string;
        employeeId: string;
        totalDays: number;
    }>;
}

// =====================================
// CALENDAR VIEW
// =====================================

export interface LeaveCalendarEntry {
    id: string;
    userId: string;
    userName: string;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    status: LeaveStatus;
}

// =====================================
// HELPER TYPES
// =====================================

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
    paid: 'Paid Leave',
    sick: 'Sick Leave',
    casual: 'Casual Leave',
    unpaid: 'Unpaid Leave',
    maternity: 'Maternity Leave',
    paternity: 'Paternity Leave',
    bereavement: 'Bereavement Leave',
    compensatory: 'Compensatory Off',
};

export const LEAVE_STATUS_COLORS: Record<LeaveStatus, string> = {
    pending: 'warning',
    approved: 'success',
    rejected: 'error',
    cancelled: 'neutral',
};
