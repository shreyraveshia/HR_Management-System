/**
 * Date Helper Utilities
 * 
 * Common date manipulation functions for:
 * - Date range calculations
 * - Work hours calculation
 * - Business day logic
 */

// =====================================
// DATE MANIPULATION
// =====================================

/**
 * Get start of day (00:00:00.000)
 */
export const getStartOfDay = (date: Date = new Date()): Date => {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    return start;
};

/**
 * Get end of day (23:59:59.999)
 */
export const getEndOfDay = (date: Date = new Date()): Date => {
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    return end;
};

/**
 * Get start and end dates for a month
 */
export const getMonthDateRange = (
    month: number,
    year: number
): { startDate: Date; endDate: Date } => {
    const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    return { startDate, endDate };
};

/**
 * Get date range for current month
 */
export const getCurrentMonthRange = (): { startDate: Date; endDate: Date } => {
    const now = new Date();
    return getMonthDateRange(now.getMonth() + 1, now.getFullYear());
};

/**
 * Format date as YYYY-MM-DD
 */
export const formatDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * Parse date string (YYYY-MM-DD) to Date
 */
export const parseDateString = (dateString: string): Date => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
};

// =====================================
// WORK HOURS CALCULATION
// =====================================

/**
 * Calculate work hours between check-in and check-out
 * Returns hours as decimal (e.g., 8.5)
 */
export const calculateWorkHours = (
    checkIn: Date,
    checkOut: Date
): number => {
    if (!checkIn || !checkOut) return 0;

    const diffMs = checkOut.getTime() - checkIn.getTime();
    const hours = diffMs / (1000 * 60 * 60);

    // Round to 2 decimal places
    return Math.round(hours * 100) / 100;
};

/**
 * Format hours to "Xh Ym" format
 */
export const formatWorkHours = (hours: number): string => {
    if (hours <= 0) return '0h 0m';

    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);

    return `${wholeHours}h ${minutes}m`;
};

/**
 * Check if arrival is late (after 9:30 AM)
 */
export const isLateArrival = (checkIn: Date, lateThreshold: number = 9.5): boolean => {
    const hours = checkIn.getHours();
    const minutes = checkIn.getMinutes();
    const timeInHours = hours + minutes / 60;

    return timeInHours > lateThreshold;
};

/**
 * Check if departure is early (before 6:00 PM)
 */
export const isEarlyDeparture = (checkOut: Date, earlyThreshold: number = 18): boolean => {
    const hours = checkOut.getHours();
    const minutes = checkOut.getMinutes();
    const timeInHours = hours + minutes / 60;

    return timeInHours < earlyThreshold;
};

/**
 * Determine if work duration qualifies as half-day
 * Less than 4 hours = half-day
 */
export const isHalfDay = (workHours: number, threshold: number = 4): boolean => {
    return workHours > 0 && workHours < threshold;
};

// =====================================
// BUSINESS DAY LOGIC
// =====================================

/**
 * Check if date is a weekend (Saturday or Sunday)
 */
export const isWeekend = (date: Date): boolean => {
    const day = date.getDay();
    return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
};

/**
 * Check if date is a weekday
 */
export const isWeekday = (date: Date): boolean => {
    return !isWeekend(date);
};

/**
 * Get number of working days in a month (excluding weekends)
 */
export const getWorkingDaysInMonth = (month: number, year: number): number => {
    const { startDate, endDate } = getMonthDateRange(month, year);
    let workingDays = 0;

    const current = new Date(startDate);
    while (current <= endDate) {
        if (isWeekday(current)) {
            workingDays++;
        }
        current.setDate(current.getDate() + 1);
    }

    return workingDays;
};

/**
 * Get array of working days in a month
 */
export const getWorkingDaysArray = (month: number, year: number): Date[] => {
    const { startDate, endDate } = getMonthDateRange(month, year);
    const workingDays: Date[] = [];

    const current = new Date(startDate);
    while (current <= endDate) {
        if (isWeekday(current)) {
            workingDays.push(new Date(current));
        }
        current.setDate(current.getDate() + 1);
    }

    return workingDays;
};

/**
 * Get number of days between two dates (inclusive)
 */
export const getDaysBetween = (startDate: Date, endDate: Date): number => {
    const start = getStartOfDay(startDate);
    const end = getStartOfDay(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
};

/**
 * Get number of working days between two dates
 */
export const getWorkingDaysBetween = (startDate: Date, endDate: Date): number => {
    let workingDays = 0;
    const current = new Date(getStartOfDay(startDate));
    const end = getStartOfDay(endDate);

    while (current <= end) {
        if (isWeekday(current)) {
            workingDays++;
        }
        current.setDate(current.getDate() + 1);
    }

    return workingDays;
};

// =====================================
// VALIDATION
// =====================================

/**
 * Check if date is in the future
 */
export const isFutureDate = (date: Date): boolean => {
    const today = getStartOfDay(new Date());
    const checkDate = getStartOfDay(date);
    return checkDate > today;
};

/**
 * Check if date is today
 */
export const isToday = (date: Date): boolean => {
    const today = getStartOfDay(new Date());
    const checkDate = getStartOfDay(date);
    return checkDate.getTime() === today.getTime();
};

/**
 * Validate latitude (-90 to 90)
 */
export const isValidLatitude = (lat: number): boolean => {
    return lat >= -90 && lat <= 90;
};

/**
 * Validate longitude (-180 to 180)
 */
export const isValidLongitude = (lng: number): boolean => {
    return lng >= -180 && lng <= 180;
};

// =====================================
// TIME FORMATTING
// =====================================

/**
 * Format time as HH:MM AM/PM
 */
export const formatTime = (date: Date): string => {
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });
};

/**
 * Format date as readable string
 */
export const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

/**
 * Get month name from month number (1-12)
 */
export const getMonthName = (month: number): string => {
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
    ];
    return monthNames[month - 1] || '';
};

export default {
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
};
