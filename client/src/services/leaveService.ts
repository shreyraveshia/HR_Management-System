/**
 * Leave Service
 * 
 * API calls for leave management
 */

import api from './api';

// =====================================
// TYPES
// =====================================

export type LeaveType =
    | 'casual'
    | 'sick'
    | 'paid'
    | 'unpaid'
    | 'maternity'
    | 'paternity'
    | 'bereavement'
    | 'compensatory';

export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface ApplyLeaveData {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    attachments?: string[];
}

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

export interface LeaveResponse {
    success: boolean;
    leave: {
        _id: string;
        userId: string;
        leaveType: LeaveType;
        startDate: Date;
        endDate: Date;
        totalDays: number;
        reason: string;
        status: LeaveStatus;
        reviewedBy?: string;
        reviewedOn?: Date;
        adminComments?: string;
    };
}

// =====================================
// SERVICE METHODS
// =====================================

export const leaveService = {
    /**
     * Apply for leave
     */
    applyLeave: async (data: ApplyLeaveData): Promise<LeaveResponse> => {
        return await api.post('/leaves', data);
    },

    /**
     * Get current user's leaves
     */
    getMyLeaves: async (params?: LeaveQueryParams) => {
        return await api.get('/leaves/my-leaves', { params });
    },

    /**
     * Get leave by ID
     */
    getLeaveById: async (id: string) => {
        return await api.get(`/leaves/${id}`);
    },

    /**
     * Cancel leave request
     */
    cancelLeave: async (id: string): Promise<LeaveResponse> => {
        return await api.delete(`/leaves/${id}`);
    },

    /**
     * Upload leave attachment
     */
    uploadAttachment: async (id: string, file: File) => {
        const formData = new FormData();
        formData.append('attachment', file);
        return await api.post(`/leaves/${id}/attachment`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },

    // =====================================
    // ADMIN/HR METHODS
    // =====================================

    /**
     * Get all leave requests (Admin/HR)
     */
    getAllLeaves: async (params?: LeaveQueryParams) => {
        return await api.get('/leaves/all', { params });
    },

    /**
     * Approve leave request (Admin/HR)
     */
    approveLeave: async (id: string, comments?: string): Promise<LeaveResponse> => {
        return await api.put(`/leaves/${id}/approve`, { comments });
    },

    /**
     * Reject leave request (Admin/HR)
     */
    rejectLeave: async (id: string, comments: string): Promise<LeaveResponse> => {
        return await api.put(`/leaves/${id}/reject`, { comments });
    },

    /**
     * Get leave statistics (Admin/HR)
     */
    getLeaveStats: async (params?: { month?: number; year?: number }) => {
        return await api.get('/leaves/stats', { params });
    },

    /**
     * Get leave calendar view (Admin/HR)
     */
    getLeaveCalendar: async (params: { month: number; year: number }) => {
        return await api.get('/leaves/calendar', { params });
    },

    /**
     * Get pending leaves count
     */
    getPendingCount: async () => {
        const response = await api.get('/leaves/all', { params: { status: 'pending', limit: 1 } });
        return response.pagination?.total || 0;
    },
};

export default leaveService;
