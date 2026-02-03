/**
 * Types Index
 * 
 * Central export for all type definitions
 */

// User types
export type {
    User,
    PersonalDetails,
    Address,
    JobDetails,
    LeaveBalance,
    SignUpData,
    SignInData,
    AuthResponse,
    UserQueryParams,
    UserStats,
    UserRole,
    EmploymentType,
    ShiftType,
    Gender,
} from './user.types';

// Attendance types
export type {
    Attendance,
    AttendanceStatus,
    AttendanceLocation,
    AttendanceStats,
    AttendanceQueryParams,
    CheckInData,
    CheckOutData,
    MarkAttendanceData,
    AttendanceCalendarDay,
    AttendanceCalendarMonth,
    AttendanceTrend,
} from './attendance.types';

// Leave types
export type {
    Leave,
    LeaveType,
    LeaveStatus,
    ApplyLeaveData,
    LeaveActionData,
    LeaveQueryParams,
    UserLeaveBalance,
    LeaveStats,
    LeaveSummary,
    LeaveCalendarEntry,
} from './leave.types';

export { LEAVE_TYPE_LABELS, LEAVE_STATUS_COLORS } from './leave.types';

// Salary types
export type {
    Salary,
    PaymentStatus,
    PaymentMethod,
    SalaryComponents,
    SalaryDeductions,
    AttendanceDetails,
    CreateSalaryData,
    UpdateSalaryData,
    MarkAsPaidData,
    SalaryQueryParams,
    SalaryStats,
    MonthlySalaryBreakdown,
    DepartmentSalaryBreakdown,
    SalarySlip,
} from './salary.types';

export {
    MONTH_NAMES,
    PAYMENT_STATUS_LABELS,
    PAYMENT_STATUS_COLORS,
} from './salary.types';
