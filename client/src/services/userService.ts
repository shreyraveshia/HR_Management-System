/**
 * User Service
 * 
 * API calls for user/employee management
 */

import api from './api';

// =====================================
// TYPES
// =====================================

export interface UserQueryParams {
    page?: number;
    limit?: number;
    search?: string;
    department?: string;
    role?: string;
    status?: 'active' | 'inactive';
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export interface CreateUserData {
    email: string;
    password: string;
    role?: string;
    personalDetails: {
        firstName: string;
        lastName: string;
        phone?: string;
        dateOfBirth?: string;
        gender?: string;
        address?: {
            street?: string;
            city?: string;
            state?: string;
            country?: string;
            zipCode?: string;
        };
    };
    jobDetails?: {
        designation?: string;
        department?: string;
        employmentType?: string;
        joiningDate?: string;
        reportingTo?: string;
        workLocation?: string;
    };
}

// =====================================
// SERVICE METHODS
// =====================================

export const userService = {
    /**
     * Get all users with pagination and filters
     */
    getAllUsers: async (params?: UserQueryParams) => {
        return await api.get('/users', { params });
    },

    /**
     * Get a single user by ID
     */
    getUserById: async (id: string) => {
        return await api.get(`/users/${id}`);
    },

    /**
     * Create a new user
     */
    createUser: async (data: CreateUserData) => {
        return await api.post('/users', data);
    },

    /**
     * Update a user
     */
    updateUser: async (id: string, data: Partial<CreateUserData>) => {
        return await api.put(`/users/${id}`, data);
    },

    /**
     * Deactivate a user
     */
    deactivateUser: async (id: string) => {
        return await api.put(`/users/${id}/deactivate`);
    },

    /**
     * Activate a user
     */
    activateUser: async (id: string) => {
        return await api.put(`/users/${id}/activate`);
    },

    /**
     * Delete a user permanently
     */
    deleteUser: async (id: string) => {
        return await api.delete(`/users/${id}`);
    },

    /**
     * Upload profile picture
     */
    uploadProfilePicture: async (id: string, file: File) => {
        const formData = new FormData();
        formData.append('profilePicture', file);
        return await api.post(`/users/${id}/profile-picture`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },

    /**
     * Get user statistics
     */
    getUserStats: async (id: string) => {
        return await api.get(`/users/${id}/stats`);
    },

    /**
     * Get user leave balance
     */
    getLeaveBalance: async (id: string) => {
        return await api.get(`/users/${id}/leave-balance`);
    },

    /**
     * Update leave balance
     */
    updateLeaveBalance: async (id: string, data: Record<string, number>) => {
        return await api.put(`/users/${id}/leave-balance`, data);
    },

    /**
     * Search users by name or email
     */
    searchUsers: async (query: string) => {
        return await api.get('/users/search', { params: { q: query } });
    },

    /**
     * Get users by department
     */
    getUsersByDepartment: async (department: string) => {
        return await api.get('/users', { params: { department } });
    },

    /**
     * Export users to CSV
     */
    exportUsers: async (params?: UserQueryParams) => {
        return await api.get('/users/export', { params });
    },
};

export default userService;
