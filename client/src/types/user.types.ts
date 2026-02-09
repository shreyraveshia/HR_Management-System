/**
 * User Types
 * 
 * Type definitions for user/employee data
 */

// =====================================
// USER INTERFACE
// =====================================

export interface User {
    _id: string;
    employeeId: string;
    email: string;
    role: 'employee' | 'hr' | 'admin' | 'manager';
    isActive: boolean;
    isVerified: boolean;
    personalDetails: PersonalDetails;
    jobDetails: JobDetails;
    profilePicture?: string;
    documents: IDocuments;
    leaveBalance: LeaveBalance;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export interface PersonalDetails {
    firstName: string;
    lastName: string;
    phone?: string;
    dateOfBirth?: Date | string;
    gender?: 'male' | 'female' | 'other';
    address?: Address;
}

export interface Address {
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
}

export interface JobDetails {
    department: string;
    designation: string;
    joiningDate?: Date | string;
    employmentType?: 'full-time' | 'part-time' | 'contract' | 'intern';
    shift?: 'morning' | 'evening' | 'night' | 'flexible';
    workLocation?: string;
    reportingTo?: string;
}

export interface LeaveBalance {
    paid: number;
    sick: number;
    casual: number;
    unpaid: number;
    maternity?: number;
    paternity?: number;
    compensatory?: number;
}

export interface IDocuments {
    idProof?: string;
    certificates: string[];
}

// =====================================
// AUTH DATA TYPES
// =====================================

export interface SignUpData {
    email: string;
    password: string;
    personalDetails: {
        firstName: string;
        lastName: string;
        phone?: string;
    };
}

export interface SignInData {
    email: string;
    password: string;
}

export interface AuthResponse {
    success: boolean;
    message: string;
    user: User;
    token: string;
}

// =====================================
// QUERY PARAMS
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

// =====================================
// USER STATS
// =====================================

export interface UserStats {
    totalAttendance: number;
    presentDays: number;
    absentDays: number;
    leaveDays: number;
    attendanceRate: number;
    avgWorkHours: number;
    lateArrivals: number;
}

// =====================================
// HELPER TYPES
// =====================================

export type UserRole = User['role'];
export type EmploymentType = NonNullable<JobDetails['employmentType']>;
export type ShiftType = NonNullable<JobDetails['shift']>;
export type Gender = NonNullable<PersonalDetails['gender']>;
