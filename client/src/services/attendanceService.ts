/**
 * Attendance Service
 * 
 * API calls for attendance management
 */

import api from './api';

// =====================================
// TYPES
// =====================================

export interface LocationData {
    latitude: number;
    longitude: number;
    address?: string;
}

export interface AttendanceQueryParams {
    page?: number;
    limit?: number;
    userId?: string;
    startDate?: string;
    endDate?: string;
    status?: 'present' | 'absent' | 'leave' | 'half-day';
    department?: string;
}

export interface MarkAttendanceData {
    userId: string;
    date: string;
    status: 'present' | 'absent' | 'leave' | 'half-day';
    checkIn?: string;
    checkOut?: string;
    remarks?: string;
}

export interface CheckInResponse {
    success: boolean;
    message: string;
    attendance: {
        _id: string;
        userId: string;
        date: Date;
        checkIn: Date;
        status: string;
        location?: LocationData;
    };
}

// =====================================
// SERVICE METHODS
// =====================================

export const attendanceService = {
    /**
     * Check in with location
     */
    checkIn: async (location?: LocationData): Promise<CheckInResponse> => {
        return await api.post('/attendance/check-in', { location });
    },

    /**
     * Check out
     */
    checkOut: async (location?: LocationData): Promise<CheckInResponse> => {
        return await api.post('/attendance/check-out', { location });
    },

    /**
     * Get current user's attendance history
     */
    getMyAttendance: async (params?: AttendanceQueryParams) => {
        return await api.get('/attendance/my-attendance', { params });
    },

    /**
     * Get today's attendance status
     */
    getTodayStatus: async () => {
        return await api.get('/attendance/today');
    },

    /**
     * Get all attendance records (Admin/HR)
     */
    getAllAttendance: async (params?: AttendanceQueryParams) => {
        return await api.get('/attendance/all', { params });
    },

    /**
     * Get attendance for a specific employee
     */
    getAttendanceByEmployee: async (
        employeeId: string,
        params?: AttendanceQueryParams
    ) => {
        return await api.get(`/attendance/employee/${employeeId}`, { params });
    },

    /**
     * Manually mark attendance (Admin/HR)
     */
    markAttendance: async (data: MarkAttendanceData) => {
        return await api.post('/attendance/mark', data);
    },

    /**
     * Update attendance record (Admin/HR)
     */
    updateAttendance: async (id: string, data: Partial<MarkAttendanceData>) => {
        return await api.put(`/attendance/${id}`, data);
    },

    /**
     * Delete attendance record (Admin only)
     */
    deleteAttendance: async (id: string) => {
        return await api.delete(`/attendance/${id}`);
    },

    /**
     * Get attendance statistics
     */
    getAttendanceStats: async (params?: {
        month?: number;
        year?: number;
        department?: string;
    }) => {
        return await api.get('/attendance/stats', { params });
    },

    /**
     * Get monthly attendance report
     */
    getMonthlyReport: async (params: { month: number; year: number }) => {
        return await api.get('/attendance/report', { params });
    },

    /**
     * Export attendance to CSV
     */
    exportAttendance: async (params?: AttendanceQueryParams) => {
        return await api.get('/attendance/export', { params });
    },

    /**
     * Get attendance calendar view
     */
    getCalendarView: async (params: { month: number; year: number; userId?: string }) => {
        return await api.get('/attendance/calendar', { params });
    },
};

export default attendanceService;
