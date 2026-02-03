/**
 * Utils Index
 * 
 * Export all utility functions from a single entry point
 */

export { generateToken, generateTokenWithPayload, verifyToken, decodeToken } from './generateToken';

export {
    sendEmail,
    sendVerificationEmail,
    sendPasswordResetEmail,
    sendLeaveNotification,
    verificationEmailTemplate,
    passwordResetTemplate,
    leaveApprovalTemplate,
    salaryProcessedTemplate,
    welcomeEmailTemplate,
} from './sendEmail';

export {
    initCloudinary,
    uploadToCloudinary,
    uploadProfilePicture,
    uploadDocument,
    deleteFromCloudinary,
    deleteByUrl,
    extractPublicId,
    getOptimizedUrl,
} from './cloudinary';

export {
    getStartOfDay,
    getEndOfDay,
    getMonthDateRange,
    getCurrentMonthRange,
    formatDateString,
    parseDateString,
    calculateWorkHours,
    formatWorkHours,
    isLateArrival,
    isEarlyDeparture,
    isHalfDay,
    isWeekend,
    isWeekday,
    getWorkingDaysInMonth,
    getWorkingDaysArray,
    getDaysBetween,
    getWorkingDaysBetween,
    isFutureDate,
    isToday,
    isValidLatitude,
    isValidLongitude,
    formatTime,
    formatDate,
    getMonthName,
} from './dateHelpers';

export {
    calculateLeaveDays,
    getLeaveDatesArray,
    checkLeaveConflict,
    getLeaveBalance,
    validateLeaveBalance,
    updateLeaveBalance,
    validateLeaveRequest,
    isMedicalCertificateRequired,
    getLeaveStatusLabel,
    getLeaveTypeLabel,
} from './leaveHelpers';

export {
    calculateGrossSalary,
    calculateNetSalary,
    calculateTotalDeductions,
    calculatePF,
    calculateESI,
    calculateProfessionalTax,
    calculateTDS,
    calculateSalaryForAttendance,
    getDefaultSalaryComponents,
    getDefaultDeductions,
    formatCurrency,
    formatIndianNumber,
    generateSalarySlipData,
    generateSalarySlipHTML,
} from './salaryHelpers';




