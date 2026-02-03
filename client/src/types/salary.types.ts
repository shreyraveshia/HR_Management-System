/**
 * Salary Types
 * 
 * Type definitions for payroll management
 */

import type { User } from './user.types';

// =====================================
// SALARY INTERFACE
// =====================================

export interface Salary {
    _id: string;
    userId: string | User;
    month: number;
    year: number;
    components: SalaryComponents;
    deductions: SalaryDeductions;
    grossSalary: number;
    totalDeductions: number;
    netSalary: number;
    paymentStatus: PaymentStatus;
    paymentDate?: Date | string;
    paymentMethod?: PaymentMethod;
    transactionId?: string;
    attendanceDetails?: AttendanceDetails;
    remarks?: string;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export type PaymentStatus = 'pending' | 'processed' | 'paid';
export type PaymentMethod = 'bank_transfer' | 'cheque' | 'cash' | 'upi';

// =====================================
// SALARY COMPONENTS
// =====================================

export interface SalaryComponents {
    basicSalary: number;
    houseRentAllowance: number;
    medicalAllowance: number;
    transportAllowance: number;
    specialAllowance?: number;
    dearnessAllowance?: number;
    otherAllowances: number;
}

export interface SalaryDeductions {
    providentFund: number;
    professionalTax: number;
    incomeTax: number;
    esi?: number;
    loanDeduction?: number;
    otherDeductions: number;
}

export interface AttendanceDetails {
    workingDays: number;
    presentDays: number;
    leaveDays: number;
    unpaidLeaveDays: number;
    halfDays: number;
    lateDeductions?: number;
}

// =====================================
// SALARY CREATION
// =====================================

export interface CreateSalaryData {
    userId: string;
    month: number;
    year: number;
    components: Partial<SalaryComponents>;
    deductions?: Partial<SalaryDeductions>;
    attendanceDetails?: AttendanceDetails;
    remarks?: string;
}

export interface UpdateSalaryData extends Partial<CreateSalaryData> {
    paymentStatus?: PaymentStatus;
}

export interface MarkAsPaidData {
    paymentMethod: PaymentMethod;
    transactionId?: string;
    paymentDate?: string;
}

// =====================================
// QUERY PARAMS
// =====================================

export interface SalaryQueryParams {
    page?: number;
    limit?: number;
    month?: number;
    year?: number;
    userId?: string;
    department?: string;
    status?: PaymentStatus;
}

// =====================================
// SALARY STATISTICS
// =====================================

export interface SalaryStats {
    totalGross: number;
    totalDeductions: number;
    totalNet: number;
    avgSalary: number;
    highestSalary: number;
    lowestSalary: number;
    pendingPayments: number;
    processedPayments: number;
    paidPayments: number;
}

export interface MonthlySalaryBreakdown {
    month: string;
    monthNum: number;
    totalGross: number;
    totalNet: number;
    avgSalary: number;
    employeeCount: number;
    pendingCount: number;
}

export interface DepartmentSalaryBreakdown {
    department: string;
    totalPayroll: number;
    avgSalary: number;
    employeeCount: number;
}

// =====================================
// SALARY SLIP
// =====================================

export interface SalarySlip {
    salary: Salary;
    employee: {
        _id: string;
        employeeId: string;
        name: string;
        email: string;
        department: string;
        designation: string;
        joiningDate: string;
        bankDetails?: {
            bankName?: string;
            accountNumber?: string;
            ifscCode?: string;
        };
    };
    company: {
        name: string;
        address: string;
        logo?: string;
    };
    generatedOn: Date | string;
}

// =====================================
// HELPER CONSTANTS
// =====================================

export const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
    pending: 'Pending',
    processed: 'Processed',
    paid: 'Paid',
};

export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, string> = {
    pending: 'warning',
    processed: 'primary',
    paid: 'success',
};
