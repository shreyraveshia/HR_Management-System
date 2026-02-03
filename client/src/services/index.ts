/**
 * Services Index
 * 
 * Central export for all API services
 */

export { default as api, getErrorMessage } from './api';
export type { ApiResponse, PaginatedResponse } from './api';

export { authService } from './authService';
export type { SignUpData, SignInData, AuthResponse } from './authService';

export { userService } from './userService';
export type { UserQueryParams, CreateUserData } from './userService';

export { attendanceService } from './attendanceService';
export type {
    LocationData,
    AttendanceQueryParams,
    MarkAttendanceData,
    CheckInResponse,
} from './attendanceService';

export { leaveService } from './leaveService';
export type {
    LeaveType,
    LeaveStatus,
    ApplyLeaveData,
    LeaveQueryParams,
    LeaveResponse,
} from './leaveService';

export { salaryService } from './salaryService';
export type {
    SalaryComponent,
    SalaryDeduction,
    CreateSalaryData,
    SalaryQueryParams,
    MarkAsPaidData,
} from './salaryService';

export { analyticsService } from './analyticsService';
export type {
    DashboardStats,
    AttendanceTrend,
    DepartmentStat,
    EmployeeGrowth,
    TopPerformer,
} from './analyticsService';
