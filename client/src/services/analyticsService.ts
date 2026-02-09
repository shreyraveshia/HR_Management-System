/**
 * Analytics Service
 * 
 * Service for fetching dashboard analytics data
 */

import api from './api';

export interface DashboardStats {
    totalEmployees: number;
    attendanceToday: number;
    leavesToday: number;
    pendingLeaves: number;
    absentToday: number;
}

export interface AttendanceTrend {
    name: string;
    percentage: number;
}

export interface SalaryDistribution {
    name: string;
    value: number;
    count: number;
}

export interface LeaveStat {
    name: string;
    value: number;
}

export const analyticsService = {
    /**
     * Get dashboard quick stats
     */
    getDashboardStats: async () => {
        const response = await api.get('/analytics/dashboard');
        return response.data.data;
    },

    /**
     * Get attendance trends
     */
    getAttendanceTrends: async () => {
        const response = await api.get('/analytics/attendance-trends');
        return response.data.data;
    },

    /**
     * Get salary distribution
     */
    getSalaryDistribution: async () => {
        const response = await api.get('/analytics/salary-distribution');
        return response.data.data;
    },

    /**
     * Get leave stats
     */
    getLeaveStats: async () => {
        const response = await api.get('/analytics/leave-stats');
        return response.data.data;
    },
};

export default analyticsService;
