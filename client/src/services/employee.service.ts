/**
 * Employee Service
 * 
 * API service layer for employee management operations
 */

import api from './api';

// =====================================
// TYPES
// =====================================

export interface Employee {
    _id: string;
    employeeId: string;
    email: string;
    role: 'employee' | 'hr' | 'admin';
    isActive: boolean;
    profilePicture?: string;
    personalDetails: {
        firstName: string;
        lastName: string;
        phone?: string;
        dateOfBirth?: string;
        gender?: 'male' | 'female' | 'other';
        address?: {
            street?: string;
            city?: string;
            state?: string;
            pincode?: string;
            country?: string;
        };
    };
    jobDetails: {
        department: string;
        designation: string;
        joiningDate: string;
        employmentType: 'full-time' | 'part-time' | 'contract' | 'intern';
        shift: 'morning' | 'evening' | 'night' | 'flexible';
        reportingManager?: string;
    };
    leaveBalance?: {
        paid: number;
        sick: number;
        casual: number;
        unpaid: number;
    };
    createdAt?: string;
    updatedAt?: string;
}

export interface GetEmployeesParams {
    page?: number;
    limit?: number;
    search?: string;
    department?: string;
    role?: string;
    status?: string;
    sortBy?: string;
    order?: 'asc' | 'desc';
}

export interface GetEmployeesResponse {
    success: boolean;
    users: Employee[];
    pagination: {
        total: number;
        page: number;
        pages: number;
        limit: number;
        hasNext: boolean;
        hasPrev: boolean;
    };
}

export interface CreateEmployeeData {
    employeeId: string;
    email: string;
    password: string;
    role: 'employee' | 'hr' | 'admin';
    personalDetails: {
        firstName: string;
        lastName: string;
        phone?: string;
        dateOfBirth?: string;
        gender?: 'male' | 'female' | 'other';
    };
    jobDetails: {
        department: string;
        designation: string;
        joiningDate: string;
        employmentType: 'full-time' | 'part-time' | 'contract' | 'intern';
        shift: 'morning' | 'evening' | 'night' | 'flexible';
    };
}

export interface UpdateEmployeeData {
    personalDetails?: Partial<Employee['personalDetails']>;
    jobDetails?: Partial<Employee['jobDetails']>;
    role?: 'employee' | 'hr' | 'admin';
    isActive?: boolean;
}

// =====================================
// API FUNCTIONS
// =====================================

/**
 * Get all employees with pagination and filters
 */
export const getAllEmployees = async (params: GetEmployeesParams = {}): Promise<GetEmployeesResponse> => {
    return await api.get<GetEmployeesResponse>('/users', { params });
};

/**
 * Get employee by ID
 */
export const getEmployeeById = async (id: string): Promise<{ success: boolean; user: Employee }> => {
    return await api.get(`/users/${id}`);
};

/**
 * Create new employee (uses auth signup endpoint to trigger welcome email)
 */
export const createEmployee = async (data: CreateEmployeeData): Promise<{ success: boolean; user: Employee }> => {
    return await api.post('/auth/signup', data);
};

/**
 * Update employee details
 */
export const updateEmployee = async (
    id: string,
    data: UpdateEmployeeData
): Promise<{ success: boolean; message: string; user: Employee }> => {
    return await api.put(`/users/${id}`, data);
};

/**
 * Delete employee (soft delete)
 */
export const deleteEmployee = async (
    id: string
): Promise<{ success: boolean; message: string; user: { id: string; employeeId: string; name: string } }> => {
    return await api.delete(`/users/${id}`);
};

/**
 * Upload employee profile picture
 */
export const uploadProfilePicture = async (
    id: string,
    file: File
): Promise<{ success: boolean; message: string; profilePicture: string }> => {
    const formData = new FormData();
    formData.append('profilePicture', file);

    const response = await api.post(`/users/${id}/profile-picture`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

/**
 * Get employees by department
 */
export const getEmployeesByDepartment = async (
    department: string
): Promise<{ success: boolean; count: number; employees: Employee[] }> => {
    const response = await api.get(`/users/department/${department}`);
    return response.data;
};

/**
 * Get employee statistics
 */
export const getEmployeeStats = async (id: string): Promise<{ success: boolean; stats: any }> => {
    const response = await api.get(`/users/${id}/stats`);
    return response.data;
};

/**
 * Update employee leave balance
 */
export const updateLeaveBalance = async (
    id: string,
    leaveBalance: { paid?: number; sick?: number; casual?: number; unpaid?: number }
): Promise<{ success: boolean; message: string; user: any }> => {
    const response = await api.put(`/users/${id}/leave-balance`, leaveBalance);
    return response.data;
};

export default {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    uploadProfilePicture,
    getEmployeesByDepartment,
    getEmployeeStats,
    updateLeaveBalance,
};
