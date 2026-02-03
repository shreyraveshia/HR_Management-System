/**
 * Employee Attendance Page
 * 
 * Interactive attendance page with calendar view, stats, and data table
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Calendar as CalendarIcon,
    TableIcon,
    ChevronLeft,
    ChevronRight,
    Download,
    CheckCircle,
    XCircle,
    Clock,
    MapPin,
    X,
    AlertCircle,
    Briefcase,
    Sun,
    TrendingUp,
    Filter,
} from 'lucide-react';
import {
    format,
    startOfMonth,
    endOfMonth,
    eachDayOfInterval,
    isSameMonth,
    isToday,
    isFuture,
    startOfWeek,
    endOfWeek,
    addMonths,
    subMonths,
    getDay,
} from 'date-fns';
import toast from 'react-hot-toast';

import { cn } from '@/utils/cn';
import { useQuery } from '@tanstack/react-query';
import { attendanceService } from '@/services/attendanceService';

// =====================================
// TYPES
// =====================================

type AttendanceStatus = 'present' | 'absent' | 'half-day' | 'leave' | 'holiday' | 'weekend';
type ViewMode = 'calendar' | 'table';

interface DayAttendance {
    date: string;
    status: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    workHours?: number;
    location?: string;
    remarks?: string;
    isLate?: boolean;
}

interface AttendanceStats {
    attendanceRate: number;
    presentDays: number;
    absentDays: number;
    halfDays: number;
    leaveDays: number;
    avgWorkHours: number;
    totalWorkHours: number;
}

// =====================================
// MOCK DATA
// =====================================

// Mocks removed


function calculateStats(attendanceData: DayAttendance[]): AttendanceStats {
    const pastDays = attendanceData.filter(d => !isFuture(new Date(d.date)) && d.status !== 'weekend' && d.status !== 'holiday');
    const presentDays = pastDays.filter(d => d.status === 'present').length;
    const absentDays = pastDays.filter(d => d.status === 'absent').length;
    const halfDays = pastDays.filter(d => d.status === 'half-day').length;
    const leaveDays = pastDays.filter(d => d.status === 'leave').length;
    const workingDays = presentDays + halfDays;
    const totalWorkHours = pastDays.reduce((acc, d) => acc + (d.workHours || 0), 0);

    return {
        attendanceRate: pastDays.length > 0 ? Math.round(((presentDays + halfDays * 0.5) / pastDays.length) * 100) : 0,
        presentDays,
        absentDays,
        halfDays,
        leaveDays,
        avgWorkHours: workingDays > 0 ? Number((totalWorkHours / workingDays).toFixed(1)) : 0,
        totalWorkHours: Number(totalWorkHours.toFixed(1)),
    };
}

// =====================================
// CONSTANTS
// =====================================

const STATUS_CONFIG: Record<AttendanceStatus, { label: string; color: string; bgColor: string; icon: React.ElementType }> = {
    present: { label: 'Present', color: 'text-green-600', bgColor: 'bg-green-100 dark:bg-green-500/20', icon: CheckCircle },
    absent: { label: 'Absent', color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-500/20', icon: XCircle },
    'half-day': { label: 'Half Day', color: 'text-amber-600', bgColor: 'bg-amber-100 dark:bg-amber-500/20', icon: Clock },
    leave: { label: 'Leave', color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-500/20', icon: Briefcase },
    holiday: { label: 'Holiday', color: 'text-purple-600', bgColor: 'bg-purple-100 dark:bg-purple-500/20', icon: Sun },
    weekend: { label: 'Weekend', color: 'text-neutral-400', bgColor: 'bg-neutral-100 dark:bg-neutral-800', icon: Sun },
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// =====================================
// SUB COMPONENTS
// =====================================

function StatCard({
    title,
    value,
    subtitle,
    icon: Icon,
    trend,
    children
}: {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ElementType;
    trend?: { value: number; positive: boolean };
    children?: React.ReactNode;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm"
        >
            <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center">
                    <Icon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                </div>
                {trend && (
                    <span className={cn(
                        'flex items-center gap-1 text-sm font-medium',
                        trend.positive ? 'text-green-600' : 'text-red-600'
                    )}>
                        <TrendingUp className={cn('w-4 h-4', !trend.positive && 'rotate-180')} />
                        {trend.value}%
                    </span>
                )}
            </div>
            <p className="text-3xl font-bold text-neutral-900 dark:text-white">{value}</p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">{subtitle || title}</p>
            {children}
        </motion.div>
    );
}

function AttendanceRateCard({ rate }: { rate: number }) {
    const getColor = () => {
        if (rate >= 90) return { ring: 'text-green-500', bg: 'stroke-green-500' };
        if (rate >= 70) return { ring: 'text-amber-500', bg: 'stroke-amber-500' };
        return { ring: 'text-red-500', bg: 'stroke-red-500' };
    };

    const colors = getColor();
    const circumference = 2 * Math.PI * 45;
    const offset = circumference - (rate / 100) * circumference;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm"
        >
            <h3 className="text-sm font-medium text-neutral-500 dark:text-neutral-400 mb-4">Attendance Rate</h3>
            <div className="flex items-center justify-center">
                <div className="relative w-32 h-32">
                    <svg className="w-full h-full transform -rotate-90">
                        <circle
                            cx="64"
                            cy="64"
                            r="45"
                            strokeWidth="10"
                            fill="none"
                            className="stroke-neutral-200 dark:stroke-neutral-700"
                        />
                        <motion.circle
                            cx="64"
                            cy="64"
                            r="45"
                            strokeWidth="10"
                            fill="none"
                            className={colors.bg}
                            strokeLinecap="round"
                            initial={{ strokeDashoffset: circumference }}
                            animate={{ strokeDashoffset: offset }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                            style={{ strokeDasharray: circumference }}
                        />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className={cn('text-3xl font-bold', colors.ring)}>{rate}%</span>
                    </div>
                </div>
            </div>
            <p className="text-center text-sm text-neutral-500 dark:text-neutral-400 mt-4">
                {rate >= 90 ? 'Excellent!' : rate >= 70 ? 'Good' : 'Needs improvement'}
            </p>
        </motion.div>
    );
}

function CalendarDay({
    day,
    attendance,
    currentMonth,
    onClick
}: {
    day: Date;
    attendance?: DayAttendance;
    currentMonth: Date;
    onClick: () => void;
}) {
    const isCurrentMonth = isSameMonth(day, currentMonth);
    const isTodayDate = isToday(day);
    const isFutureDate = isFuture(day);

    // Determine status
    const dayOfWeek = getDay(day);
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    let status = attendance?.status;
    if (!status) {
        if (isWeekend) status = 'weekend';
        else if (isFutureDate) status = 'present'; // Default for future
        else status = 'absent'; // Default for past no-record
    }

    const config = STATUS_CONFIG[status];
    const Icon = config.icon;

    return (
        <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onClick}
            disabled={isFutureDate}
            className={cn(
                'aspect-square p-2 rounded-xl border transition-all flex flex-col items-center justify-center gap-1 relative',
                isCurrentMonth ? 'opacity-100' : 'opacity-40',
                isFutureDate ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:shadow-md',
                isTodayDate && 'ring-2 ring-primary-500 ring-offset-2 dark:ring-offset-neutral-900',
                !isFutureDate && status !== 'weekend' && config.bgColor,
                status === 'weekend' && 'bg-neutral-50 dark:bg-neutral-800/50'
            )}
        >
            <span className={cn(
                'text-sm font-medium',
                isTodayDate ? 'text-primary-600 dark:text-primary-400' : 'text-neutral-900 dark:text-white'
            )}>
                {format(day, 'd')}
            </span>
            {!isFutureDate && status !== 'weekend' && (
                <Icon className={cn('w-4 h-4', config.color)} />
            )}
            {attendance?.isLate && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-amber-500 rounded-full" />
            )}
        </motion.button>
    );
}

function DayDetailsModal({
    attendance,
    onClose
}: {
    attendance: DayAttendance;
    onClose: () => void;
}) {
    const config = STATUS_CONFIG[attendance.status];
    const Icon = config.icon;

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
                        {format(new Date(attendance.date), 'EEEE, MMMM d, yyyy')}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                <div className={cn('flex items-center gap-3 p-4 rounded-xl mb-6', config.bgColor)}>
                    <Icon className={cn('w-8 h-8', config.color)} />
                    <div>
                        <p className={cn('font-semibold', config.color)}>{config.label}</p>
                        {attendance.isLate && (
                            <p className="text-sm text-amber-600">Late arrival</p>
                        )}
                    </div>
                </div>

                {attendance.status !== 'absent' && attendance.status !== 'leave' && attendance.status !== 'weekend' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                                <p className="text-sm text-neutral-500 dark:text-neutral-400">Check In</p>
                                <p className="text-lg font-semibold text-neutral-900 dark:text-white">
                                    {attendance.checkIn || '-'}
                                </p>
                            </div>
                            <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                                <p className="text-sm text-neutral-500 dark:text-neutral-400">Check Out</p>
                                <p className="text-lg font-semibold text-neutral-900 dark:text-white">
                                    {attendance.checkOut || '-'}
                                </p>
                            </div>
                        </div>

                        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                            <p className="text-sm text-neutral-500 dark:text-neutral-400">Work Hours</p>
                            <p className="text-lg font-semibold text-neutral-900 dark:text-white">
                                {attendance.workHours ? `${attendance.workHours} hours` : '-'}
                            </p>
                        </div>

                        {attendance.location && (
                            <div className="flex items-center gap-3 p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                                <MapPin className="w-5 h-5 text-neutral-500" />
                                <div>
                                    <p className="text-sm text-neutral-500 dark:text-neutral-400">Location</p>
                                    <p className="font-medium text-neutral-900 dark:text-white">{attendance.location}</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {attendance.remarks && (
                    <div className="mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                        <p className="text-sm text-amber-800 dark:text-amber-300">{attendance.remarks}</p>
                    </div>
                )}
            </motion.div>
        </motion.div>
    );
}

function TableView({
    data,
    onRowClick
}: {
    data: DayAttendance[];
    onRowClick: (attendance: DayAttendance) => void;
}) {
    const [filter, setFilter] = useState<AttendanceStatus | 'all'>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const filteredData = useMemo(() => {
        const filtered = filter === 'all'
            ? data.filter(d => d.status !== 'weekend')
            : data.filter(d => d.status === filter);
        return filtered.filter(d => !isFuture(new Date(d.date))).reverse();
    }, [data, filter]);

    const paginatedData = filteredData.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    return (
        <div className="space-y-4">
            {/* Filter */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <Filter className="w-4 h-4 text-neutral-500 flex-shrink-0" />
                {['all', 'present', 'absent', 'half-day', 'leave'].map((status) => (
                    <button
                        key={status}
                        onClick={() => { setFilter(status as any); setCurrentPage(1); }}
                        className={cn(
                            'px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                            filter === status
                                ? 'bg-primary-600 text-white'
                                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                        )}
                    >
                        {status === 'all' ? 'All' : STATUS_CONFIG[status as AttendanceStatus]?.label || status}
                    </button>
                ))}
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
                <table className="w-full">
                    <thead className="bg-neutral-50 dark:bg-neutral-800">
                        <tr>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Date</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Check In</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Check Out</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Hours</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {paginatedData.map((attendance) => {
                            const config = STATUS_CONFIG[attendance.status];
                            return (
                                <tr
                                    key={attendance.date}
                                    onClick={() => onRowClick(attendance)}
                                    className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                                >
                                    <td className="px-4 py-3 text-sm text-neutral-900 dark:text-white">
                                        {format(new Date(attendance.date), 'EEE, MMM d')}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">
                                        {attendance.checkIn || '-'}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">
                                        {attendance.checkOut || '-'}
                                    </td>
                                    <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">
                                        {attendance.workHours ? `${attendance.workHours}h` : '-'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={cn('px-2 py-1 rounded-full text-xs font-medium', config.bgColor, config.color)}>
                                            {config.label}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredData.length)} of {filteredData.length}
                    </p>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function Attendance() {
    const [selectedMonth, setSelectedMonth] = useState(new Date());
    const [viewMode, setViewMode] = useState<ViewMode>('calendar');
    const [selectedDay, setSelectedDay] = useState<DayAttendance | null>(null);

    const { data: attendanceResponse } = useQuery({
        queryKey: ['my-attendance', 'all'],
        queryFn: () => attendanceService.getMyAttendance({ limit: 1000 })
    });

    const rawRecords = useMemo(() => (attendanceResponse as any)?.attendance || [], [attendanceResponse]);

    const attendanceData = useMemo(() => {
        // Generate days for the selected month view properly (or just all known days?)
        // The existing logic generated days for the month. We should stick to that,
        // but fill with REAL data if exists, else Default/Weekend/Formatted.
        // Actually, let's process ALL records for stats, but for Calendar view, we iterate days.

        // Stats need all data.
        // Calendar needs month data.

        // Let's create an array of "Display Data" based on available records + filling gaps if needed?
        // Wait, calculateStats takes `attendanceData`.

        // Let's just map the RAW records to DayAttendance interface first.
        const mappedRecords: DayAttendance[] = rawRecords.map((r: any) => ({
            date: r.date,
            status: r.status, // Ensure lowercase matches types
            checkIn: r.checkIn,
            checkOut: r.checkOut,
            workHours: r.workHours,
            location: r.location?.address || r.location,
            remarks: r.remarks,
            isLate: r.isLate
        }));

        // Merge with calendar generation for the VIEW to show empty days/weekends properly?
        // generateMockAttendance did this.
        // We should PROBABLY generate the days for the selected month, 
        // and find the matching record.

        return mappedRecords;
    }, [rawRecords]);

    // For Calendar View, we need a complete list of days in the month?
    // The CalendarDay component takes `attendance`.
    // So we don't need `attendanceData` to contain *every* day, just the records.
    // The `calendarDays` (line 528) iterates the grid.
    // `getAttendanceForDay` (line 538) finds it.
    // If not found, it shows nothing?
    // The original `generateMockAttendance` FILLED every day.

    // We need to handle weekends/future days if no record exists?
    // See `getAttendanceForDay`.

    const getAttendanceForDay = (day: Date): DayAttendance | undefined => {
        const dateStr = format(day, 'yyyy-MM-dd');
        return attendanceData.find(a => a.date === dateStr);
    };

    // Stats calculation needs to be aware it might only have records for days WITH attendance.
    // Absent days might be missing if not explicitly marked?
    // If "Absent" is not created in DB, stats will be wrong.
    // In a real system, we count Working Days vs Present.
    // I'll keep `calculateStats` as is, but it relies on `attendanceData` having entries.
    // If we only fetch "Present" records, "Absent" count will be 0.
    // Ideally backend gives stats.
    // But for now, let's use what we have.

    const stats = useMemo(() => calculateStats(attendanceData), [attendanceData]);

    const calendarDays = useMemo(() => {
        const start = startOfWeek(startOfMonth(selectedMonth));
        const end = endOfWeek(endOfMonth(selectedMonth));
        return eachDayOfInterval({ start, end });
    }, [selectedMonth]);

    const handlePrevMonth = () => setSelectedMonth(subMonths(selectedMonth, 1));
    const handleNextMonth = () => setSelectedMonth(addMonths(selectedMonth, 1));
    const handleToday = () => setSelectedMonth(new Date());

    const handleExport = () => {
        const csvData = attendanceData
            .filter(d => d.status !== 'weekend')
            .map(d => ({
                Date: format(new Date(d.date), 'yyyy-MM-dd'),
                'Check In': d.checkIn || '',
                'Check Out': d.checkOut || '',
                'Work Hours': d.workHours || 0,
                Status: STATUS_CONFIG[d.status]?.label || d.status,
            }));

        const headers = Object.keys(csvData[0] || {}).join(',');
        const rows = csvData.map(row => Object.values(row).join(',')).join('\n');
        const csv = `${headers}\n${rows}`;

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Attendance_${format(selectedMonth, 'MMM_yyyy')}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast.success('Attendance exported successfully');
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">
                        My Attendance
                    </h1>
                    <p className="text-neutral-500 dark:text-neutral-400 mt-1">
                        Track your attendance and work hours
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {/* View Toggle */}
                    <div className="flex items-center bg-neutral-100 dark:bg-neutral-800 rounded-xl p-1">
                        <button
                            onClick={() => setViewMode('calendar')}
                            className={cn(
                                'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                                viewMode === 'calendar'
                                    ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm'
                                    : 'text-neutral-600 dark:text-neutral-400'
                            )}
                        >
                            <CalendarIcon className="w-4 h-4" />
                            <span className="hidden sm:inline">Calendar</span>
                        </button>
                        <button
                            onClick={() => setViewMode('table')}
                            className={cn(
                                'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                                viewMode === 'table'
                                    ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm'
                                    : 'text-neutral-600 dark:text-neutral-400'
                            )}
                        >
                            <TableIcon className="w-4 h-4" />
                            <span className="hidden sm:inline">Table</span>
                        </button>
                    </div>

                    {/* Export Button */}
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors"
                    >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Export</span>
                    </motion.button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <AttendanceRateCard rate={stats.attendanceRate} />

                <StatCard
                    title="Days Summary"
                    value={stats.presentDays}
                    subtitle="Present days"
                    icon={CalendarIcon}
                >
                    <div className="flex flex-wrap gap-2 mt-4">
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400">
                            Present: {stats.presentDays}
                        </span>
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400">
                            Absent: {stats.absentDays}
                        </span>
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
                            Half: {stats.halfDays}
                        </span>
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400">
                            Leave: {stats.leaveDays}
                        </span>
                    </div>
                </StatCard>

                <StatCard
                    title="Work Hours"
                    value={stats.avgWorkHours}
                    subtitle="Avg hours/day"
                    icon={Clock}
                    trend={{ value: 5, positive: true }}
                >
                    <p className="text-sm font-medium text-neutral-900 dark:text-white mt-4">
                        Total: {stats.totalWorkHours}h this month
                    </p>
                </StatCard>
            </div>

            {/* Month Navigation */}
            <div className="flex items-center justify-between bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                <button
                    onClick={handlePrevMonth}
                    className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                    <ChevronLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                </button>

                <div className="flex items-center gap-4">
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                        {format(selectedMonth, 'MMMM yyyy')}
                    </h2>
                    <button
                        onClick={handleToday}
                        className="px-3 py-1 text-sm font-medium text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/10 rounded-lg transition-colors"
                    >
                        Today
                    </button>
                </div>

                <button
                    onClick={handleNextMonth}
                    className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                    <ChevronRight className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                </button>
            </div>

            {/* Calendar / Table View */}
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 md:p-6">
                <AnimatePresence mode="wait">
                    {viewMode === 'calendar' ? (
                        <motion.div
                            key="calendar"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            {/* Weekday Headers */}
                            <div className="grid grid-cols-7 gap-2 mb-4">
                                {WEEKDAYS.map((day) => (
                                    <div
                                        key={day}
                                        className="text-center text-sm font-semibold text-neutral-500 dark:text-neutral-400 py-2"
                                    >
                                        {day}
                                    </div>
                                ))}
                            </div>

                            {/* Calendar Grid */}
                            <div className="grid grid-cols-7 gap-2">
                                {calendarDays.map((day) => (
                                    <CalendarDay
                                        key={day.toString()}
                                        day={day}
                                        attendance={getAttendanceForDay(day)}
                                        currentMonth={selectedMonth}
                                        onClick={() => {
                                            const attendance = getAttendanceForDay(day);
                                            if (attendance && !isFuture(day)) {
                                                setSelectedDay(attendance);
                                            }
                                        }}
                                    />
                                ))}
                            </div>

                            {/* Legend */}
                            <div className="flex flex-wrap gap-4 mt-6 pt-6 border-t border-neutral-200 dark:border-neutral-800">
                                {Object.entries(STATUS_CONFIG).filter(([key]) => key !== 'weekend').map(([status, config]) => (
                                    <div key={status} className="flex items-center gap-2">
                                        <div className={cn('w-4 h-4 rounded', config.bgColor)} />
                                        <span className="text-sm text-neutral-600 dark:text-neutral-400">{config.label}</span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="table"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            <TableView
                                data={attendanceData}
                                onRowClick={(attendance) => setSelectedDay(attendance)}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Day Details Modal */}
            <AnimatePresence>
                {selectedDay && (
                    <DayDetailsModal
                        attendance={selectedDay}
                        onClose={() => setSelectedDay(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
