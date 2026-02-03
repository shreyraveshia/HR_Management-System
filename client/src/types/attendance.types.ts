/**
 * Attendance Types
 * 
 * Type definitions for attendance data
 */

import type { User } from './user.types';

// =====================================
// ATTENDANCE INTERFACE
// =====================================

export interface Attendance {
    _id: string;
    userId: string | User;
    date: Date | string;
    checkIn?: Date | string;
    checkOut?: Date | string;
    status: AttendanceStatus;
    workHours?: number;
    breakDuration?: number;
    location?: AttendanceLocation;
    checkOutLocation?: AttendanceLocation;
    isLate: boolean;
    isEarlyCheckout: boolean;
    remarks?: string;
    markedBy?: string | User;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export type AttendanceStatus =
    | 'present'
    | 'absent'
    | 'half-day'
    | 'leave'
    | 'holiday'
    | 'weekend';

export interface AttendanceLocation {
    latitude: number;
    longitude: number;
    address?: string;
    accuracy?: number;
}

// =====================================
// ATTENDANCE STATISTICS
// =====================================

export interface AttendanceStats {
    totalDays: number;
    workingDays: number;
    presentDays: number;
    absentDays: number;
    leaveDays: number;
    halfDays: number;
    holidays: number;
    weekends: number;
    lateDays: number;
    earlyCheckouts: number;
    totalWorkHours: number;
    avgWorkHours: number;
    attendanceRate: number;
    punctualityRate: number;
}

// =====================================
// QUERY PARAMS
// =====================================

export interface AttendanceQueryParams {
    page?: number;
    limit?: number;
    userId?: string;
    startDate?: string;
    endDate?: string;
    status?: AttendanceStatus;
    department?: string;
    isLate?: boolean;
}

// =====================================
// CHECK-IN/OUT DATA
// =====================================

export interface CheckInData {
    location?: AttendanceLocation;
    remarks?: string;
}

export interface CheckOutData {
    location?: AttendanceLocation;
    remarks?: string;
}

export interface MarkAttendanceData {
    userId: string;
    date: string;
    status: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    workHours?: number;
    remarks?: string;
}

// =====================================
// CALENDAR VIEW
// =====================================

export interface AttendanceCalendarDay {
    date: string;
    status: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    workHours?: number;
    isLate?: boolean;
}

export interface AttendanceCalendarMonth {
    month: number;
    year: number;
    days: AttendanceCalendarDay[];
    stats: {
        presentDays: number;
        absentDays: number;
        leaveDays: number;
        totalWorkHours: number;
    };
}

// =====================================
// ATTENDANCE TRENDS
// =====================================

export interface AttendanceTrend {
    date: string;
    presentCount: number;
    absentCount: number;
    leaveCount: number;
    lateCount: number;
    rate: number;
    avgWorkHours: number;
}
