/**
 * Admin Attendance Management Page
 * 
 * Comprehensive attendance management with filters, table/calendar views, and manual marking
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    Calendar,
    List,
    Plus,
    Download,
    X,
    Clock,
    CheckCircle,
    XCircle,
    Users,
    Edit,
    Eye,
    ChevronLeft,
    ChevronRight,
    MapPin,
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, subDays, addMonths, subMonths, isFuture, getDay } from 'date-fns';
import toast from 'react-hot-toast';

import { cn } from '@/utils/cn';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { attendanceService } from '@/services/attendanceService';
import employeeService from '@/services/employee.service';

// =====================================
// TYPES & SCHEMAS
// =====================================

type AttendanceStatus = 'present' | 'absent' | 'half-day' | 'leave' | 'holiday' | 'weekend';

interface Employee {
    _id: string;
    employeeId: string;
    personalDetails: {
        firstName: string;
        lastName: string;
    };
    jobDetails: {
        department: string;
    };
}

interface AttendanceRecord {
    _id: string;
    employee: Employee;
    date: string;
    status: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    workHours?: number;
    isLate?: boolean;
    remarks?: string;
    location?: string;
    markedBy?: string;
}

const markAttendanceSchema = z.object({
    employeeId: z.string().min(1, 'Employee is required'),
    date: z.string().min(1, 'Date is required'),
    status: z.enum(['present', 'absent', 'half-day', 'leave', 'holiday']),
    checkIn: z.string().optional(),
    checkOut: z.string().optional(),
    remarks: z.string().optional(),
}).refine((data) => {
    if (data.checkIn && data.checkOut) {
        return data.checkOut > data.checkIn;
    }
    return true;
}, {
    message: 'Check-out time must be after check-in time',
    path: ['checkOut'],
});

type MarkAttendanceForm = z.infer<typeof markAttendanceSchema>;

// =====================================
// MOCK DATA
// =====================================

const DEPARTMENTS = ['Engineering', 'HR', 'Sales', 'Marketing', 'Finance', 'Operations'];

// Mocks removed
// DEPARTMENTS definition kept at line 91, removing duplicate here



// =====================================
// CONSTANTS
// =====================================

const STATUS_CONFIG: Record<AttendanceStatus, { label: string; icon: React.ElementType; color: string; bgColor: string }> = {
    present: { label: 'Present', icon: CheckCircle, color: 'text-green-600', bgColor: 'bg-green-100 dark:bg-green-500/20' },
    absent: { label: 'Absent', icon: XCircle, color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-500/20' },
    'half-day': { label: 'Half Day', icon: Clock, color: 'text-amber-600', bgColor: 'bg-amber-100 dark:bg-amber-500/20' },
    leave: { label: 'On Leave', icon: Calendar, color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-500/20' },
    holiday: { label: 'Holiday', icon: Calendar, color: 'text-purple-600', bgColor: 'bg-purple-100 dark:bg-purple-500/20' },
    weekend: { label: 'Weekend', icon: Calendar, color: 'text-neutral-500', bgColor: 'bg-neutral-100 dark:bg-neutral-700' },
};

// =====================================
// SUB COMPONENTS
// =====================================

function SummaryCard({
    title,
    value,
    subtitle,
    icon: Icon,
    color
}: {
    title: string;
    value: number;
    subtitle?: string;
    icon: React.ElementType;
    color: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5"
        >
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">{title}</p>
                    <p className="text-3xl font-bold text-neutral-900 dark:text-white mt-1">{value}</p>
                    {subtitle && (
                        <p className={cn('text-sm font-medium mt-1', color)}>{subtitle}</p>
                    )}
                </div>
                <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', color.replace('text-', 'bg-').replace('-600', '-100'), 'dark:bg-opacity-20')}>
                    <Icon className={cn('w-6 h-6', color)} />
                </div>
            </div>
        </motion.div>
    );
}

function MarkAttendanceModal({
    isOpen,
    onClose,
    employees,
    editingRecord,
    onSuccess
}: {
    isOpen: boolean;
    onClose: () => void;
    employees: Employee[];
    editingRecord: AttendanceRecord | null;
    onSuccess: (record: AttendanceRecord) => void;
}) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isEditing = !!editingRecord;

    const {
        register,
        handleSubmit,
        watch,
        reset,
        formState: { errors },
    } = useForm<MarkAttendanceForm>({
        resolver: zodResolver(markAttendanceSchema),
        defaultValues: editingRecord ? {
            employeeId: editingRecord.employee._id,
            date: editingRecord.date,
            status: editingRecord.status as any,
            checkIn: editingRecord.checkIn,
            checkOut: editingRecord.checkOut,
            remarks: editingRecord.remarks,
        } : {
            date: format(new Date(), 'yyyy-MM-dd'),
            status: 'present',
        },
    });

    const status = watch('status');

    const onSubmit = async (data: MarkAttendanceForm) => {
        setIsSubmitting(true);
        try {
            if (isEditing && editingRecord) {
                await attendanceService.updateAttendance(editingRecord._id, {
                    userId: data.employeeId,
                    date: data.date,
                    status: data.status as any,
                    checkIn: data.checkIn,
                    checkOut: data.checkOut,
                    remarks: data.remarks
                });
            } else {
                await attendanceService.markAttendance({
                    userId: data.employeeId,
                    date: data.date,
                    status: data.status as any,
                    checkIn: data.checkIn,
                    checkOut: data.checkOut,
                    remarks: data.remarks
                });
            }

            onSuccess({} as any); // Trigger refresh
            toast.success(isEditing ? 'Attendance updated' : 'Attendance marked');
            reset();
            onClose();
        } catch (error: any) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Failed to mark attendance');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-md w-full shadow-xl"
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                        {isEditing ? 'Edit Attendance' : 'Mark Attendance'}
                    </h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {/* Employee */}
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Employee *
                        </label>
                        <select
                            {...register('employeeId')}
                            disabled={isEditing}
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
                        >
                            <option value="">Select Employee</option>
                            {employees.map(emp => (
                                <option key={emp._id} value={emp._id}>
                                    {emp.personalDetails.firstName} {emp.personalDetails.lastName} ({emp.employeeId})
                                </option>
                            ))}
                        </select>
                        {errors.employeeId && <p className="text-red-500 text-sm mt-1">{errors.employeeId.message}</p>}
                    </div>

                    {/* Date */}
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Date *
                        </label>
                        <input
                            {...register('date')}
                            type="date"
                            max={format(new Date(), 'yyyy-MM-dd')}
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                        />
                        {errors.date && <p className="text-red-500 text-sm mt-1">{errors.date.message}</p>}
                    </div>

                    {/* Status */}
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Status *
                        </label>
                        <select
                            {...register('status')}
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                        >
                            <option value="present">Present</option>
                            <option value="absent">Absent</option>
                            <option value="half-day">Half Day</option>
                            <option value="leave">On Leave</option>
                            <option value="holiday">Holiday</option>
                        </select>
                    </div>

                    {/* Time fields (only for Present/Half-day) */}
                    {(status === 'present' || status === 'half-day') && (
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Check-in Time
                                </label>
                                <input
                                    {...register('checkIn')}
                                    type="time"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Check-out Time
                                </label>
                                <input
                                    {...register('checkOut')}
                                    type="time"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                />
                                {errors.checkOut && <p className="text-red-500 text-sm mt-1">{errors.checkOut.message}</p>}
                            </div>
                        </div>
                    )}

                    {/* Remarks */}
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Remarks
                        </label>
                        <textarea
                            {...register('remarks')}
                            rows={2}
                            placeholder="Optional remarks..."
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 resize-none"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-6 py-2.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                            Cancel
                        </button>
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 flex items-center justify-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 disabled:opacity-50"
                        >
                            {isSubmitting ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>{isEditing ? 'Update' : 'Mark'} Attendance</>
                            )}
                        </motion.button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
}

function ViewDetailsModal({ record, onClose }: { record: AttendanceRecord; onClose: () => void }) {
    const config = STATUS_CONFIG[record.status];
    const StatusIcon = config.icon;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-md w-full shadow-xl"
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Attendance Details</h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                {/* Employee Info */}
                <div className="flex items-center gap-4 mb-6 p-4 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-bold">
                        {record.employee.personalDetails.firstName[0]}{record.employee.personalDetails.lastName[0]}
                    </div>
                    <div>
                        <p className="font-semibold text-neutral-900 dark:text-white">
                            {record.employee.personalDetails.firstName} {record.employee.personalDetails.lastName}
                        </p>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                            {record.employee.employeeId} • {record.employee.jobDetails.department}
                        </p>
                    </div>
                </div>

                {/* Status */}
                <div className={cn('flex items-center gap-3 p-4 rounded-xl mb-4', config.bgColor)}>
                    <StatusIcon className={cn('w-6 h-6', config.color)} />
                    <span className={cn('font-semibold', config.color)}>{config.label}</span>
                    {record.isLate && (
                        <span className="ml-auto px-2 py-0.5 bg-amber-500 text-white text-xs rounded-full">Late</span>
                    )}
                </div>

                {/* Details Grid */}
                <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                        <Calendar className="w-5 h-5 text-neutral-400" />
                        <div>
                            <p className="text-xs text-neutral-500">Date</p>
                            <p className="font-medium text-neutral-900 dark:text-white">
                                {format(new Date(record.date), 'EEEE, MMM dd, yyyy')}
                            </p>
                        </div>
                    </div>

                    {record.checkIn && (
                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                                <p className="text-xs text-neutral-500">Check-in</p>
                                <p className="font-medium text-neutral-900 dark:text-white">{record.checkIn}</p>
                            </div>
                            <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                                <p className="text-xs text-neutral-500">Check-out</p>
                                <p className="font-medium text-neutral-900 dark:text-white">{record.checkOut || '-'}</p>
                            </div>
                        </div>
                    )}

                    {record.workHours !== undefined && record.workHours > 0 && (
                        <div className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <Clock className="w-5 h-5 text-neutral-400" />
                            <div>
                                <p className="text-xs text-neutral-500">Work Hours</p>
                                <p className="font-medium text-neutral-900 dark:text-white">{record.workHours} hours</p>
                            </div>
                        </div>
                    )}

                    {record.location && (
                        <div className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <MapPin className="w-5 h-5 text-neutral-400" />
                            <div>
                                <p className="text-xs text-neutral-500">Location</p>
                                <p className="font-medium text-neutral-900 dark:text-white">{record.location}</p>
                            </div>
                        </div>
                    )}

                    {record.remarks && (
                        <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <p className="text-xs text-neutral-500 mb-1">Remarks</p>
                            <p className="text-neutral-900 dark:text-white">{record.remarks}</p>
                        </div>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
}

function CalendarView({
    employee,
    records,
    currentMonth,
    onMonthChange,
    onDayClick
}: {
    employee: Employee | null;
    records: AttendanceRecord[];
    currentMonth: Date;
    onMonthChange: (date: Date) => void;
    onDayClick: (record: AttendanceRecord) => void;
}) {
    const days = eachDayOfInterval({
        start: startOfMonth(currentMonth),
        end: endOfMonth(currentMonth),
    });

    const firstDayOfMonth = getDay(startOfMonth(currentMonth));
    const emptyDays = Array(firstDayOfMonth).fill(null);

    const getRecordForDay = (day: Date) => {
        return records.find(r =>
            r.employee._id === employee?._id &&
            isSameDay(new Date(r.date), day)
        );
    };

    if (!employee) {
        return (
            <div className="text-center py-16 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800">
                <Calendar className="w-16 h-16 text-neutral-300 dark:text-neutral-600 mx-auto mb-4" />
                <p className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                    Select an Employee
                </p>
                <p className="text-neutral-500 dark:text-neutral-400">
                    Choose an employee from the dropdown to view their calendar
                </p>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6">
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-6">
                <button
                    onClick={() => onMonthChange(subMonths(currentMonth, 1))}
                    className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
                    {format(currentMonth, 'MMMM yyyy')}
                </h3>
                <button
                    onClick={() => onMonthChange(addMonths(currentMonth, 1))}
                    className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                    <ChevronRight className="w-5 h-5" />
                </button>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-2 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="text-center text-sm font-medium text-neutral-500 dark:text-neutral-400 py-2">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-2">
                {emptyDays.map((_, i) => <div key={`empty-${i}`} />)}
                {days.map((day) => {
                    const record = getRecordForDay(day);
                    const dayOfWeek = getDay(day);
                    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
                    const config = record ? STATUS_CONFIG[record.status] : isWeekend ? STATUS_CONFIG.weekend : null;

                    return (
                        <motion.button
                            key={day.toISOString()}
                            whileHover={{ scale: 1.05 }}
                            onClick={() => record && onDayClick(record)}
                            disabled={!record}
                            className={cn(
                                'aspect-square rounded-xl p-2 text-center transition-colors relative',
                                isToday(day) && 'ring-2 ring-primary-500',
                                isFuture(day) && 'opacity-50',
                                config?.bgColor || 'bg-neutral-50 dark:bg-neutral-800',
                                record && 'cursor-pointer hover:opacity-80'
                            )}
                        >
                            <span className={cn(
                                'text-sm font-medium',
                                config?.color || 'text-neutral-400'
                            )}>
                                {format(day, 'd')}
                            </span>
                            {record?.checkIn && (
                                <p className="text-[10px] text-neutral-500 mt-1">{record.checkIn}</p>
                            )}
                            {record?.isLate && (
                                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500" />
                            )}
                        </motion.button>
                    );
                })}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                {Object.entries(STATUS_CONFIG).filter(([key]) => key !== 'weekend').map(([key, config]) => (
                    <div key={key} className="flex items-center gap-2">
                        <span className={cn('w-3 h-3 rounded-full', config.bgColor)} />
                        <span className="text-xs text-neutral-600 dark:text-neutral-400">{config.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function AttendanceManagement() {
    const queryClient = useQueryClient();
    const [view, setView] = useState<'table' | 'calendar'>('table');

    // Filters
    const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [employeeFilter, setEmployeeFilter] = useState('all');
    const [departmentFilter, setDepartmentFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [currentMonth, setCurrentMonth] = useState(new Date());

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Modals
    const [showMarkModal, setShowMarkModal] = useState(false);
    const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
    const [viewingRecord, setViewingRecord] = useState<AttendanceRecord | null>(null);

    // Fetch Employees
    const { data: employeesResponse } = useQuery({
        queryKey: ['employees', 'all'],
        queryFn: () => employeeService.getAllEmployees({ limit: 1000 })
    });

    const employees = useMemo(() => (employeesResponse as any)?.users || [], [employeesResponse]);

    // Fetch Attendance
    const { data: attendanceResponse, isLoading } = useQuery({
        queryKey: ['attendance', 'all'],
        queryFn: () => attendanceService.getAllAttendance({ limit: 1000 })
    });

    const records = useMemo(() => {
        const res = attendanceResponse as any;
        return res?.attendance || res?.data || [];
    }, [attendanceResponse]);

    // Filtered records
    const filteredRecords = useMemo(() => {
        return records.filter((r: AttendanceRecord) => {
            if (view === 'table' && selectedDate && r.date !== selectedDate) return false;
            // For calendar view, we don't filter by date here (handled by View)

            if (employeeFilter !== 'all' && r.employee._id !== employeeFilter) return false;
            if (departmentFilter !== 'all' && r.employee.jobDetails.department !== departmentFilter) return false;
            if (statusFilter !== 'all' && r.status !== statusFilter) return false;
            return true;
        }).sort((a: AttendanceRecord, b: AttendanceRecord) => b.date.localeCompare(a.date));
    }, [records, selectedDate, employeeFilter, departmentFilter, statusFilter, view]);

    // Pagination
    const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);
    const paginatedRecords = filteredRecords.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Summary stats for selected date (always based on selected date regardless of view?)
    const summary = useMemo(() => {
        // Stats should reflect the "Day" selected in Date Filter
        const dateRecords = records.filter((r: AttendanceRecord) => r.date === selectedDate);
        return {
            total: employees.length,
            present: dateRecords.filter((r: AttendanceRecord) => r.status === 'present').length,
            absent: dateRecords.filter((r: AttendanceRecord) => r.status === 'absent').length,
            onLeave: dateRecords.filter((r: AttendanceRecord) => r.status === 'leave').length,
        };
    }, [records, selectedDate, employees.length]);

    const clearFilters = () => {
        setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
        setEmployeeFilter('all');
        setDepartmentFilter('all');
        setStatusFilter('all');
        setCurrentPage(1);
    };

    const handleMarkSuccess = () => {
        queryClient.invalidateQueries({ queryKey: ['attendance'] });
        setEditingRecord(null);
    };

    const handleExport = () => {
        const csv = [
            ['Employee ID', 'Name', 'Department', 'Date', 'Status', 'Check In', 'Check Out', 'Work Hours'],
            ...filteredRecords.map(r => [
                r.employee.employeeId,
                `${r.employee.personalDetails.firstName} ${r.employee.personalDetails.lastName}`,
                r.employee.jobDetails.department,
                r.date,
                r.status,
                r.checkIn || '',
                r.checkOut || '',
                r.workHours?.toString() || '',
            ])
        ].map(row => row.join(',')).join('\n');

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Attendance_${selectedDate}.csv`;
        a.click();
        toast.success('Attendance report exported');
    };

    const selectedEmployee = employeeFilter !== 'all'
        ? employees.find(e => e._id === employeeFilter) || null
        : null;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">
                        Attendance Management
                    </h1>
                    <p className="text-neutral-500 dark:text-neutral-400 mt-1">
                        View and manage employee attendance records
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                        <Download className="w-4 h-4" />
                        Export
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => { setEditingRecord(null); setShowMarkModal(true); }}
                        className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 shadow-lg shadow-primary-500/25"
                    >
                        <Plus className="w-5 h-5" />
                        Mark Attendance
                    </motion.button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4 p-4 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800">
                <div>
                    <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">Date</label>
                    <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => { setSelectedDate(e.target.value); setCurrentPage(1); }}
                        className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm"
                    />
                </div>

                <div>
                    <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">Employee</label>
                    <select
                        value={employeeFilter}
                        onChange={(e) => { setEmployeeFilter(e.target.value); setCurrentPage(1); }}
                        className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm min-w-[180px]"
                    >
                        <option value="all">All Employees</option>
                        {employees.map(emp => (
                            <option key={emp._id} value={emp._id}>
                                {emp.personalDetails.firstName} {emp.personalDetails.lastName}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">Department</label>
                    <select
                        value={departmentFilter}
                        onChange={(e) => { setDepartmentFilter(e.target.value); setCurrentPage(1); }}
                        className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm"
                    >
                        <option value="all">All Departments</option>
                        {DEPARTMENTS.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">Status</label>
                    <select
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                        className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm"
                    >
                        <option value="all">All Status</option>
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                        <option value="half-day">Half Day</option>
                        <option value="leave">On Leave</option>
                    </select>
                </div>

                <div className="flex items-end">
                    <button
                        onClick={clearFilters}
                        className="flex items-center gap-2 px-4 py-2 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                    >
                        <X className="w-4 h-4" />
                        Clear
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <SummaryCard
                    title="Total Employees"
                    value={summary.total}
                    subtitle="Active employees"
                    icon={Users}
                    color="text-neutral-600"
                />
                <SummaryCard
                    title="Present"
                    value={summary.present}
                    subtitle={`${Math.round((summary.present / summary.total) * 100)}% attendance`}
                    icon={CheckCircle}
                    color="text-green-600"
                />
                <SummaryCard
                    title="Absent"
                    value={summary.absent}
                    subtitle={`${Math.round((summary.absent / summary.total) * 100)}%`}
                    icon={XCircle}
                    color="text-red-600"
                />
                <SummaryCard
                    title="On Leave"
                    value={summary.onLeave}
                    icon={Calendar}
                    color="text-blue-600"
                />
            </div>

            {/* View Toggle */}
            <div className="flex items-center gap-2">
                <button
                    onClick={() => setView('table')}
                    className={cn(
                        'flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors',
                        view === 'table'
                            ? 'bg-primary-600 text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    )}
                >
                    <List className="w-4 h-4" />
                    Table View
                </button>
                <button
                    onClick={() => setView('calendar')}
                    className={cn(
                        'flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors',
                        view === 'calendar'
                            ? 'bg-primary-600 text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    )}
                >
                    <Calendar className="w-4 h-4" />
                    Calendar View
                </button>
            </div>

            {/* Content */}
            {view === 'table' ? (
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-neutral-50 dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700">
                                <tr>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Employee</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Department</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Date</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Check In</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Check Out</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Hours</th>
                                    <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Status</th>
                                    <th className="px-4 py-3 text-right text-sm font-semibold text-neutral-900 dark:text-white">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                                {paginatedRecords.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-16 text-center">
                                            <Calendar className="w-12 h-12 text-neutral-300 dark:text-neutral-600 mx-auto mb-4" />
                                            <p className="text-lg font-semibold text-neutral-900 dark:text-white">No records found</p>
                                            <p className="text-neutral-500 dark:text-neutral-400 mt-1">Try adjusting your filters</p>
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedRecords.map((record) => {
                                        const config = STATUS_CONFIG[record.status];
                                        const StatusIcon = config.icon;
                                        return (
                                            <tr key={record._id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-xs font-semibold">
                                                            {record.employee.personalDetails.firstName[0]}{record.employee.personalDetails.lastName[0]}
                                                        </div>
                                                        <div>
                                                            <p className="font-medium text-neutral-900 dark:text-white text-sm">
                                                                {record.employee.personalDetails.firstName} {record.employee.personalDetails.lastName}
                                                            </p>
                                                            <p className="text-xs text-neutral-500">{record.employee.employeeId}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">
                                                    {record.employee.jobDetails.department}
                                                </td>
                                                <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">
                                                    {format(new Date(record.date), 'MMM dd, yyyy')}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={cn('text-sm', record.isLate ? 'text-amber-600 font-medium' : 'text-neutral-600 dark:text-neutral-400')}>
                                                        {record.checkIn || '-'}
                                                    </span>
                                                    {record.isLate && <span className="ml-1 text-xs text-amber-500">(Late)</span>}
                                                </td>
                                                <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">
                                                    {record.checkOut || '-'}
                                                </td>
                                                <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">
                                                    {record.workHours ? `${record.workHours}h` : '-'}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={cn('flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium w-fit', config.bgColor, config.color)}>
                                                        <StatusIcon className="w-3 h-3" />
                                                        {config.label}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => setViewingRecord(record)}
                                                            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                                        >
                                                            <Eye className="w-4 h-4 text-neutral-500" />
                                                        </button>
                                                        <button
                                                            onClick={() => { setEditingRecord(record); setShowMarkModal(true); }}
                                                            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                                        >
                                                            <Edit className="w-4 h-4 text-neutral-500" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {filteredRecords.length > 0 && (
                        <div className="flex items-center justify-between p-4 border-t border-neutral-200 dark:border-neutral-800">
                            <p className="text-sm text-neutral-500 dark:text-neutral-400">
                                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredRecords.length)} of {filteredRecords.length}
                            </p>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((page) => (
                                    <button
                                        key={page}
                                        onClick={() => setCurrentPage(page)}
                                        className={cn(
                                            'w-8 h-8 rounded-lg text-sm font-medium',
                                            page === currentPage
                                                ? 'bg-primary-600 text-white'
                                                : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                                        )}
                                    >
                                        {page}
                                    </button>
                                ))}
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <CalendarView
                    employee={selectedEmployee}
                    records={records}
                    currentMonth={currentMonth}
                    onMonthChange={setCurrentMonth}
                    onDayClick={setViewingRecord}
                />
            )}

            {/* Modals */}
            <AnimatePresence>
                {showMarkModal && (
                    <MarkAttendanceModal
                        isOpen={showMarkModal}
                        onClose={() => { setShowMarkModal(false); setEditingRecord(null); }}
                        employees={employees}
                        editingRecord={editingRecord}
                        onSuccess={handleMarkSuccess}
                    />
                )}
                {viewingRecord && (
                    <ViewDetailsModal
                        record={viewingRecord}
                        onClose={() => setViewingRecord(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
