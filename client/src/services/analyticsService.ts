/**
 * Analytics Service
 * 
 * API calls for dashboard analytics and reporting
 */

import api from './api';

// =====================================
// TYPES
// =====================================

export interface DashboardStats {
    totalEmployees: number;
    presentToday: number;
    absentToday: number;
    onLeaveToday: number;
    lateArrivals: number;
    pendingLeaves: number;
    newEmployeesThisMonth: number;
    attendanceRate: number;
}

export interface AttendanceTrend {
    date: string;
    presentCount: number;
    absentCount: number;
    leaveCount: number;
    lateCount: number;
    rate: number;
    avgWorkHours: number;
}

export interface DepartmentStat {
    department: string;
    employeeCount: number;
    attendanceRate: number;
    leavesTaken: number;
    avgSalary: number;
    totalPayroll: number;
}

export interface EmployeeGrowth {
    month: string;
    monthNum: number;
    newHires: number;
    totalEmployees: number;
}

export interface TopPerformer {
    id: string;
    employeeId: string;
    name: string;
    department: string;
    designation: string;
    profilePicture?: string;
    stats: {
        presentDays: number;
        lateDays: number;
        leaveDays: number;
        avgWorkHours: number;
        attendanceRate: number;
    };
    score: number;
}

// =====================================
// SERVICE METHODS
// =====================================

export const analyticsService = {
    /**
     * Get dashboard statistics
     */
    getDashboardStats: async (): Promise<{
        success: boolean;
        stats: DashboardStats;
        departmentBreakdown: Array<{ _id: string; count: number }>;
        lastUpdated: string;
    }> => {
        return await api.get('/analytics/dashboard');
    },

    /**
     * Get attendance trends for charts
     */
    getAttendanceTrends: async (params?: {
        startDate?: string;
        endDate?: string;
        department?: string;
    }): Promise<{
        success: boolean;
        totalEmployees: number;
        trends: AttendanceTrend[];
    }> => {
        return await api.get('/analytics/attendance-trends', { params });
    },

    /**
     * Get leave summary statistics
     */
    getLeaveSummary: async (params?: {
        month?: number;
        year?: number;
    }): Promise<{
        success: boolean;
        summary: {
            byType: Array<{ _id: string; count: number; totalDays: number }>;
            approvalStats: Array<{ _id: string; count: number }>;
            byDepartment: Array<{ _id: string; count: number; totalDays: number }>;
            topLeaveTakers: Array<{
                _id: string;
                name: string;
                employeeId: string;
                totalDays: number;
            }>;
        };
    }> => {
        return await api.get('/analytics/leave-summary', { params });
    },

    /**
     * Get department-wise statistics
     */
    getDepartmentStats: async (): Promise<{
        success: boolean;
        departmentStats: DepartmentStat[];
    }> => {
        return await api.get('/analytics/department-stats');
    },

    /**
     * Get employee growth trends
     */
    getEmployeeGrowth: async (params?: {
        year?: number;
    }): Promise<{
        success: boolean;
        year: number;
        startingCount: number;
        currentCount: number;
        netGrowth: number;
        growth: EmployeeGrowth[];
    }> => {
        return await api.get('/analytics/employee-growth', { params });
    },

    /**
     * Get payroll insights
     */
    getPayrollInsights: async (params?: {
        year?: number;
    }): Promise<{
        success: boolean;
        insights: {
            totalPayroll: string;
            avgSalary: string;
            salaryRange: { min: string; max: string };
            pendingPayments: string;
        };
        monthlyBreakdown: Array<{
            month: string;
            monthNum: number;
            totalGross: number;
            totalNet: number;
            avgSalary: number;
            employeeCount: number;
            pendingCount: number;
        }>;
        departmentBreakdown: Array<{
            department: string;
            totalPayroll: number;
            avgSalary: number;
            employeeCount: number;
        }>;
    }> => {
        return await api.get('/analytics/payroll-insights', { params });
    },

    /**
     * Get attendance heatmap data
     */
    getAttendanceHeatmap: async (params: {
        month: number;
        year: number;
    }): Promise<{
        success: boolean;
        heatmap: Array<{
            date: string;
            presentCount: number;
            rate: number;
            value: number;
        }>;
    }> => {
        return await api.get('/analytics/attendance-heatmap', { params });
    },

    /**
     * Get top performing employees
     */
    getTopPerformers: async (params?: {
        month?: number;
        year?: number;
    }): Promise<{
        success: boolean;
        performers: TopPerformer[];
    }> => {
        return await api.get('/analytics/top-performers', { params });
    },

    /**
     * Export analytics report
     */
    exportReport: async (params?: {
        reportType?: 'attendance' | 'leave' | 'payroll';
        startDate?: string;
        endDate?: string;
        format?: 'json' | 'csv';
    }) => {
        return await api.get('/analytics/export', { params });
    },
};

export default analyticsService;
