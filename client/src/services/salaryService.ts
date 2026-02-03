/**
 * Salary Service
 * 
 * API calls for payroll/salary management
 */

import api from './api';

// =====================================
// TYPES
// =====================================

export interface SalaryComponents {
    basicSalary: number;
    houseRentAllowance: number;
    medicalAllowance: number;
    transportAllowance: number;
    otherAllowances: number;
}

export interface SalaryDeductions {
    providentFund: number;
    professionalTax: number;
    incomeTax: number;
    otherDeductions: number;
}

export type PaymentStatus = 'pending' | 'processed' | 'paid';

export interface SalaryRecord {
    _id: string;
    userId: {
        _id: string;
        employeeId: string;
        personalDetails: { firstName: string; lastName: string };
        jobDetails: { department: string; designation: string };
        email?: string;
    };
    month: number;
    year: number;
    components: SalaryComponents;
    deductions: SalaryDeductions;
    grossSalary: number;
    netSalary: number;
    attendanceDetails?: {
        workingDays: number;
        presentDays: number;
        leaveDays: number;
        unpaidLeaveDays: number;
    };
    paymentStatus: PaymentStatus;
    paymentDate?: string;
    paymentMethod?: string;
    transactionId?: string;
    remarks?: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateSalaryData {
    userId: string;
    month: number;
    year: number;
    components: SalaryComponents;
    deductions?: SalaryDeductions;
    remarks?: string;
}

export interface UpdateSalaryData {
    components?: SalaryComponents;
    deductions?: SalaryDeductions;
    paymentStatus?: PaymentStatus;
    remarks?: string;
}

export interface SalaryQueryParams {
    page?: number;
    limit?: number;
    month?: number;
    year?: number;
    userId?: string;
    department?: string;
    status?: string;
}

export interface MarkAsPaidData {
    paymentMethod: string;
    transactionId?: string;
}

export interface YearlySalaryData {
    employee: {
        id: string;
        name: string;
        employeeId: string;
        department: string;
    };
    year: number;
    yearlySalary: {
        month: string;
        monthNum: number;
        grossSalary: number;
        netSalary: number;
        deductions: number;
        status: PaymentStatus;
    }[];
    totalCTC: {
        gross: string;
        net: string;
        deductions: string;
        grossAmount: number;
        netAmount: number;
    };
}

// =====================================
// SERVICE
// =====================================

export const salaryService = {
    /**
     * Get current user's salary (single record)
     */
    getMySalary: async (params?: { month?: number; year?: number }) => {
        const response = await api.get('/salary/my-salary', { params });
        return response.data;
    },

    /**
     * Get salary slip (JSON)
     */
    getSalarySlip: async (id: string) => {
        const response = await api.get(`/salary/${id}/slip`);
        return response.data;
    },

    /**
     * Download salary slip PDF
     */
    downloadSalarySlipPDF: async (id: string, fileName: string = 'salary-slip') => {
        const response = await api.get(`/salary/${id}/slip/pdf`, {
            responseType: 'blob',
        });

        // Create download link for HTML content (backend returns HTML)
        const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/html' }));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName.endsWith('.html') ? fileName : `${fileName}.html`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    },

    // =====================================
    // ADMIN/HR METHODS
    // =====================================

    /**
     * Get all salaries
     */
    getAllSalaries: async (params?: SalaryQueryParams) => {
        const response = await api.get('/salary/all', { params });
        return response.data;
    },

    /**
     * Create salary record
     */
    createSalary: async (data: CreateSalaryData) => {
        const response = await api.post('/salary', data);
        return response.data;
    },

    /**
     * Update salary record
     */
    updateSalary: async (id: string, data: UpdateSalaryData) => {
        const response = await api.put(`/salary/${id}`, data);
        return response.data;
    },

    /**
     * Delete salary record
     */
    deleteSalary: async (id: string) => {
        const response = await api.delete(`/salary/${id}`);
        return response.data;
    },

    /**
     * Mark salary as paid
     */
    markAsPaid: async (id: string, data: MarkAsPaidData) => {
        const response = await api.put(`/salary/${id}/pay`, data);
        return response.data;
    },

    /**
     * Get salary statistics
     */
    getSalaryStats: async (params?: { year?: number }) => {
        const response = await api.get('/salary/stats', { params });
        return response.data;
    },

    /**
     * Export salaries
     */
    exportSalaries: async (params?: SalaryQueryParams) => {
        const response = await api.get('/salary/export', {
            params: { ...params, format: 'csv' },
            responseType: 'blob'
        });

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `payroll_export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    },

    /**
     * Get user's yearly salary breakdown
     */
    getUserYearlySalary: async (userId: string, year?: number) => {
        const response = await api.get(`/salary/user/${userId}/yearly`, {
            params: { year },
        });
        return response.data as YearlySalaryData;
    },
};

export default salaryService;
