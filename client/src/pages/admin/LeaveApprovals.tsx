/**
 * Admin Leave Approvals Page
 * 
 * Comprehensive leave approval interface with tabs, request cards, and approve/reject modals
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Clock,
    CheckCircle,
    XCircle,
    Calendar,
    AlertCircle,
    Eye,
    Paperclip,
    Download,
    ChevronLeft,
    ChevronRight,
    Search,
    X,
    Users,
    Info,
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, getDay, subMonths, addMonths } from 'date-fns';
import toast from 'react-hot-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { leaveService } from '@/services/leaveService';

import { cn } from '@/utils/cn';

// =====================================
// TYPES
// =====================================

type LeaveType = 'paid' | 'sick' | 'casual' | 'unpaid' | 'maternity' | 'paternity' | 'bereavement' | 'compensatory';
type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

interface Employee {
    _id: string;
    employeeId: string;
    personalDetails: {
        firstName: string;
        lastName: string;
    };
    jobDetails: {
        department: string;
        designation: string;
    };
    profilePicture?: string;
}

interface LeaveRequest {
    _id: string;
    userId: Employee;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    totalDays: number;
    reason: string;
    status: LeaveStatus;
    appliedOn: string;
    reviewedOn?: string;
    adminComments?: string;
    attachments?: string[];
}

interface LeaveBalance {
    paid: number;
    sick: number;
    casual: number;
    unpaid: number;
}

// =====================================
// MOCK DATA
// =====================================

// MOCK DATA REMOVED
// const mockLeaveBalances = ...

// =====================================
// CONSTANTS
// =====================================

const LEAVE_TYPE_CONFIG: Record<LeaveType, { label: string; color: string; bgColor: string }> = {
    paid: { label: 'Paid Leave', color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-500/20' },
    sick: { label: 'Sick Leave', color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-500/20' },
    casual: { label: 'Casual Leave', color: 'text-purple-600', bgColor: 'bg-purple-100 dark:bg-purple-500/20' },
    unpaid: { label: 'Unpaid Leave', color: 'text-neutral-600', bgColor: 'bg-neutral-100 dark:bg-neutral-500/20' },
    maternity: { label: 'Maternity', color: 'text-pink-600', bgColor: 'bg-pink-100 dark:bg-pink-500/20' },
    paternity: { label: 'Paternity', color: 'text-indigo-600', bgColor: 'bg-indigo-100 dark:bg-indigo-500/20' },
    bereavement: { label: 'Bereavement', color: 'text-slate-600', bgColor: 'bg-slate-100 dark:bg-slate-500/20' },
    compensatory: { label: 'Compensatory', color: 'text-orange-600', bgColor: 'bg-orange-100 dark:bg-orange-500/20' },
};

const STATUS_CONFIG: Record<LeaveStatus, { label: string; icon: React.ElementType; color: string; bgColor: string }> = {
    pending: { label: 'Pending', icon: Clock, color: 'text-amber-600', bgColor: 'bg-amber-100 dark:bg-amber-500/20' },
    approved: { label: 'Approved', icon: CheckCircle, color: 'text-green-600', bgColor: 'bg-green-100 dark:bg-green-500/20' },
    rejected: { label: 'Rejected', icon: XCircle, color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-500/20' },
};

// =====================================
// SUB COMPONENTS
// =====================================

function SummaryCard({
    title,
    value,
    subtitle,
    icon: Icon,
    color,
    pulse
}: {
    title: string;
    value: number;
    subtitle?: string;
    icon: React.ElementType;
    color: string;
    pulse?: boolean;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5"
        >
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">{title}</p>
                        {pulse && value > 0 && (
                            <span className="flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-amber-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                            </span>
                        )}
                    </div>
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

function LeaveRequestCard({
    leave,
    onApprove,
    onReject,
    onView
}: {
    leave: LeaveRequest;
    onApprove: () => void;
    onReject: () => void;
    onView: () => void;
}) {
    const typeConfig = LEAVE_TYPE_CONFIG[leave.leaveType];
    const statusConfig = STATUS_CONFIG[leave.status];
    const StatusIcon = statusConfig.icon;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 hover:shadow-lg transition-shadow"
        >
            <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                {/* Employee Info */}
                <div className="flex gap-4 flex-1">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                        {leave.userId.personalDetails.firstName[0]}{leave.userId.personalDetails.lastName[0]}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="font-semibold text-lg text-neutral-900 dark:text-white">
                                {leave.userId.personalDetails.firstName} {leave.userId.personalDetails.lastName}
                            </h3>
                            <span className="px-2 py-0.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 text-xs font-medium rounded-full">
                                {leave.userId.employeeId}
                            </span>
                        </div>

                        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-3">
                            {leave.userId.jobDetails.designation} • {leave.userId.jobDetails.department}
                        </p>

                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium', typeConfig.bgColor, typeConfig.color)}>
                                {typeConfig.label}
                            </span>
                            <span className={cn('flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium', statusConfig.bgColor, statusConfig.color)}>
                                <StatusIcon className="w-3 h-3" />
                                {statusConfig.label}
                            </span>
                        </div>

                        {/* Date Info */}
                        <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-600 dark:text-neutral-400 mb-3">
                            <div className="flex items-center gap-1.5">
                                <Calendar className="w-4 h-4" />
                                <span>
                                    {format(new Date(leave.startDate), 'MMM dd')} - {format(new Date(leave.endDate), 'MMM dd, yyyy')}
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Clock className="w-4 h-4" />
                                <span>{leave.totalDays} {leave.totalDays === 1 ? 'day' : 'days'}</span>
                            </div>
                        </div>

                        {/* Reason */}
                        <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl mb-3">
                            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">Reason:</p>
                            <p className="text-sm text-neutral-700 dark:text-neutral-300">{leave.reason}</p>
                        </div>

                        {/* Attachments */}
                        {leave.attachments && leave.attachments.length > 0 && (
                            <div className="flex items-center gap-2 mb-3">
                                <Paperclip className="w-4 h-4 text-neutral-400" />
                                <a href="#" className="text-sm text-primary-600 dark:text-primary-400 hover:underline">
                                    View Attachment ({leave.attachments.length})
                                </a>
                            </div>
                        )}

                        {/* Timestamps */}
                        <div className="flex flex-wrap gap-4 text-xs text-neutral-400">
                            <span>Applied: {format(new Date(leave.appliedOn), 'MMM dd, yyyy')}</span>
                            {leave.reviewedOn && (
                                <span>Reviewed: {format(new Date(leave.reviewedOn), 'MMM dd, yyyy')}</span>
                            )}
                        </div>

                        {/* Admin Comments */}
                        {leave.adminComments && (
                            <div className={cn(
                                'mt-3 p-3 rounded-xl border',
                                leave.status === 'approved'
                                    ? 'bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20'
                                    : 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20'
                            )}>
                                <p className={cn(
                                    'text-xs font-medium mb-1',
                                    leave.status === 'approved' ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'
                                )}>
                                    Admin Comment:
                                </p>
                                <p className={cn(
                                    'text-sm',
                                    leave.status === 'approved' ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'
                                )}>
                                    {leave.adminComments}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Actions */}
                {leave.status === 'pending' && (
                    <div className="flex lg:flex-col gap-2 flex-shrink-0">
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={onApprove}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition-colors"
                        >
                            <CheckCircle className="w-4 h-4" />
                            Approve
                        </motion.button>
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={onReject}
                            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors"
                        >
                            <XCircle className="w-4 h-4" />
                            Reject
                        </motion.button>
                        <button
                            onClick={onView}
                            className="flex items-center gap-2 px-4 py-2 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                        >
                            <Eye className="w-4 h-4" />
                            View
                        </button>
                    </div>
                )}
            </div>
        </motion.div>
    );
}

function ApproveModal({
    leave,
    onClose,
    onConfirm
}: {
    leave: LeaveRequest;
    onClose: () => void;
    onConfirm: (comments: string) => void;
}) {
    const [comments, setComments] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleConfirm = async () => {
        setIsSubmitting(true);
        // await new Promise(resolve => setTimeout(resolve, 1000)); // Remove artificial delay
        onConfirm(comments);
        setIsSubmitting(false);
    };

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
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Approve Leave Request</h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                <p className="text-neutral-600 dark:text-neutral-400 mb-4">
                    You are about to approve <span className="font-semibold">{leave.totalDays} days</span> of {LEAVE_TYPE_CONFIG[leave.leaveType].label.toLowerCase()} for <span className="font-semibold">{leave.userId.personalDetails.firstName}</span>.
                </p>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                        Comments (Optional)
                    </label>
                    <textarea
                        value={comments}
                        onChange={(e) => setComments(e.target.value)}
                        rows={3}
                        placeholder="Add any comments..."
                        className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 resize-none"
                    />
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-2.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                        Cancel
                    </button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleConfirm}
                        disabled={isSubmitting}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 disabled:opacity-50"
                    >
                        {isSubmitting ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                <CheckCircle className="w-4 h-4" />
                                Approve Leave
                            </>
                        )}
                    </motion.button>
                </div>
            </motion.div>
        </motion.div>
    );
}

function RejectModal({
    leave,
    onClose,
    onConfirm
}: {
    leave: LeaveRequest;
    onClose: () => void;
    onConfirm: (comments: string) => void;
}) {
    const [comments, setComments] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleConfirm = async () => {
        if (!comments.trim()) {
            setError('Reason is required');
            return;
        }
        setIsSubmitting(true);
        await new Promise(resolve => setTimeout(resolve, 1000));
        onConfirm(comments);
        setIsSubmitting(false);
    };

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
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Reject Leave Request</h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                <p className="text-neutral-600 dark:text-neutral-400 mb-4">
                    Please provide a reason for rejecting this leave request from <span className="font-semibold">{leave.userId.personalDetails.firstName}</span>.
                </p>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                        Reason for Rejection <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        value={comments}
                        onChange={(e) => { setComments(e.target.value); setError(''); }}
                        rows={4}
                        placeholder="Explain why this leave is being rejected..."
                        className={cn(
                            'w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 resize-none',
                            error ? 'border-red-500' : 'border-neutral-300 dark:border-neutral-700'
                        )}
                    />
                    {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
                </div>

                {/* Warning */}
                <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl mb-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="font-medium text-red-900 dark:text-red-100">Warning</p>
                            <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                                The employee will be notified of this rejection and your comments.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-2.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                        Cancel
                    </button>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleConfirm}
                        disabled={isSubmitting}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 disabled:opacity-50"
                    >
                        {isSubmitting ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                <XCircle className="w-4 h-4" />
                                Reject Leave
                            </>
                        )}
                    </motion.button>
                </div>
            </motion.div>
        </motion.div>
    );
}

function LeaveCalendar({ leaves, currentMonth, onMonthChange }: {
    leaves: LeaveRequest[];
    currentMonth: Date;
    onMonthChange: (date: Date) => void;
}) {
    const days = eachDayOfInterval({
        start: startOfMonth(currentMonth),
        end: endOfMonth(currentMonth),
    });

    const firstDayOfMonth = getDay(startOfMonth(currentMonth));
    const emptyDays = Array(firstDayOfMonth).fill(null);

    const getLeavesForDay = (day: Date) => {
        return leaves.filter(l => {
            const start = new Date(l.startDate);
            const end = new Date(l.endDate);
            return day >= start && day <= end;
        });
    };

    return (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Leave Calendar</h3>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => onMonthChange(subMonths(currentMonth, 1))}
                        className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="font-medium text-neutral-900 dark:text-white min-w-[140px] text-center">
                        {format(currentMonth, 'MMMM yyyy')}
                    </span>
                    <button
                        onClick={() => onMonthChange(addMonths(currentMonth, 1))}
                        className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="text-center text-sm font-medium text-neutral-500 dark:text-neutral-400 py-2">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
                {emptyDays.map((_, i) => <div key={`empty-${i}`} />)}
                {days.map((day) => {
                    const dayLeaves = getLeavesForDay(day);
                    const dayOfWeek = getDay(day);
                    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                    return (
                        <div
                            key={day.toISOString()}
                            className={cn(
                                'min-h-[80px] p-2 rounded-xl border transition-colors',
                                isWeekend
                                    ? 'bg-neutral-50 dark:bg-neutral-800/50 border-transparent'
                                    : 'border-neutral-200 dark:border-neutral-700',
                                dayLeaves.length > 0 && 'bg-primary-50 dark:bg-primary-500/10'
                            )}
                        >
                            <span className={cn(
                                'text-sm font-medium',
                                isWeekend ? 'text-neutral-400' : 'text-neutral-900 dark:text-white'
                            )}>
                                {format(day, 'd')}
                            </span>
                            <div className="mt-1 space-y-1">
                                {dayLeaves.slice(0, 2).map(l => (
                                    <div
                                        key={l._id}
                                        className={cn(
                                            'text-[10px] px-1 py-0.5 rounded truncate',
                                            LEAVE_TYPE_CONFIG[l.leaveType].bgColor,
                                            LEAVE_TYPE_CONFIG[l.leaveType].color
                                        )}
                                    >
                                        {l.userId.personalDetails.firstName}
                                    </div>
                                ))}
                                {dayLeaves.length > 2 && (
                                    <div className="text-[10px] text-neutral-500">+{dayLeaves.length - 2} more</div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

// ... imports
// import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'; // Removed duplicate
// import { leaveService } from '@/services/leaveService'; // Removed duplicate

// ... (keep types and sub-components roughly the same, but remove mock data definitions)

export default function LeaveApprovals() {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentMonth, setCurrentMonth] = useState(new Date());

    // Modals
    const [approvingLeave, setApprovingLeave] = useState<LeaveRequest | null>(null);
    const [rejectingLeave, setRejectingLeave] = useState<LeaveRequest | null>(null);

    // Fetch leaves
    const { data: leavesResponse, isLoading } = useQuery({
        queryKey: ['leaves', 'all'], // Fetch all for admin
        queryFn: () => leaveService.getAllLeaves({ limit: 1000 }), // Get sufficient history
        retry: 1
    });

    const leaves = useMemo(() => {
        // Handle different response structures gracefully
        const res = leavesResponse as any;
        if (res?.success && Array.isArray(res?.leaves)) return res.leaves;
        if (res?.data?.leaves && Array.isArray(res.data.leaves)) return res.data.leaves;
        if (Array.isArray(res)) return res;
        if (res?.users) return res.users; // Fallback
        return [];
    }, [leavesResponse]);

    // Approve mutation
    const approveMutation = useMutation({
        mutationFn: ({ id, comments }: { id: string; comments: string }) =>
            leaveService.approveLeave(id, comments),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['leaves'] });
            toast.success('Leave request approved');
            setApprovingLeave(null);
        },
        onError: (error: any) => {
            toast.error(error.message || 'Failed to approve leave');
        }
    });

    // Reject mutation
    const rejectMutation = useMutation({
        mutationFn: ({ id, comments }: { id: string; comments: string }) =>
            leaveService.rejectLeave(id, comments),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['leaves'] });
            toast.success('Leave request rejected');
            setRejectingLeave(null);
        },
        onError: (error: any) => {
            toast.error(error.message || 'Failed to reject leave');
        }
    });

    // Summary stats
    const summary = useMemo(() => ({
        pending: leaves.filter((l: LeaveRequest) => l.status === 'pending').length,
        approved: leaves.filter((l: LeaveRequest) => l.status === 'approved').length,
        approvedDays: leaves.filter((l: LeaveRequest) => l.status === 'approved').reduce((sum: number, l: LeaveRequest) => sum + (l.totalDays || 0), 0),
        rejected: leaves.filter((l: LeaveRequest) => l.status === 'rejected').length,
    }), [leaves]);

    // Filtered leaves
    const filteredLeaves = useMemo(() => {
        let result = leaves;

        if (activeTab !== 'all') {
            result = result.filter((l: LeaveRequest) => l.status === activeTab);
        }

        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter((l: LeaveRequest) =>
                `${l.userId.personalDetails.firstName} ${l.userId.personalDetails.lastName}`.toLowerCase().includes(query) ||
                l.userId.employeeId.toLowerCase().includes(query)
            );
        }

        return result.sort((a: LeaveRequest, b: LeaveRequest) => new Date(b.appliedOn).getTime() - new Date(a.appliedOn).getTime());
    }, [leaves, activeTab, searchQuery]);

    const approvedLeaves = useMemo(() =>
        leaves.filter((l: LeaveRequest) => l.status === 'approved')
        , [leaves]);

    const handleApprove = (comments: string) => {
        if (!approvingLeave) return;
        approveMutation.mutate({ id: approvingLeave._id, comments });
    };

    const handleReject = (comments: string) => {
        if (!rejectingLeave) return;
        rejectMutation.mutate({ id: rejectingLeave._id, comments });
    };

    const tabCounts = {
        pending: summary.pending,
        approved: summary.approved,
        rejected: summary.rejected,
        all: leaves.length,
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    // ... rest of render


    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">
                        Leave Approvals
                    </h1>
                    <p className="text-neutral-500 dark:text-neutral-400 mt-1">
                        Review and manage employee leave requests
                    </p>
                </div>

                <button className="flex items-center gap-2 px-4 py-2 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800">
                    <Download className="w-4 h-4" />
                    Export Report
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SummaryCard
                    title="Pending Requests"
                    value={summary.pending}
                    subtitle="Awaiting review"
                    icon={Clock}
                    color="text-amber-600"
                    pulse
                />
                <SummaryCard
                    title="Approved This Month"
                    value={summary.approved}
                    subtitle={`${summary.approvedDays} days approved`}
                    icon={CheckCircle}
                    color="text-green-600"
                />
                <SummaryCard
                    title="Rejected This Month"
                    value={summary.rejected}
                    icon={XCircle}
                    color="text-red-600"
                />
            </div>

            {/* Tabs & Search */}
            <div className="flex flex-col md:flex-row md:items-center gap-4 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                <div className="flex items-center gap-2 overflow-x-auto">
                    {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={cn(
                                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                                activeTab === tab
                                    ? 'bg-primary-600 text-white'
                                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                            )}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                            <span className={cn(
                                'px-1.5 py-0.5 rounded-full text-xs',
                                activeTab === tab
                                    ? 'bg-white/20 text-white'
                                    : tab === 'pending' && tabCounts[tab] > 0
                                        ? 'bg-amber-500 text-white'
                                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-400'
                            )}>
                                {tabCounts[tab]}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="flex-1 md:max-w-xs ml-auto">
                    <div className="flex items-center gap-2 px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                        <Search className="w-4 h-4 text-neutral-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by employee..."
                            className="bg-transparent border-none outline-none text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 w-full"
                        />
                    </div>
                </div>
            </div>

            {/* Leave Requests List */}
            <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                    {filteredLeaves.length > 0 ? (
                        filteredLeaves.map((leave) => (
                            <LeaveRequestCard
                                key={leave._id}
                                leave={leave}
                                onApprove={() => setApprovingLeave(leave)}
                                onReject={() => setRejectingLeave(leave)}
                                onView={() => { }}
                            />
                        ))
                    ) : (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-center py-16 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800"
                        >
                            <Users className="w-16 h-16 text-neutral-300 dark:text-neutral-600 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                                No leave requests found
                            </h3>
                            <p className="text-neutral-500 dark:text-neutral-400">
                                {activeTab === 'pending'
                                    ? 'No pending leave requests to review'
                                    : `No ${activeTab} leave requests`
                                }
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Leave Calendar */}
            <LeaveCalendar
                leaves={approvedLeaves}
                currentMonth={currentMonth}
                onMonthChange={setCurrentMonth}
            />

            {/* Modals */}
            <AnimatePresence>
                {approvingLeave && (
                    <ApproveModal
                        leave={approvingLeave}
                        onClose={() => setApprovingLeave(null)}
                        onConfirm={handleApprove}
                    />
                )}
                {rejectingLeave && (
                    <RejectModal
                        leave={rejectingLeave}
                        onClose={() => setRejectingLeave(null)}
                        onConfirm={handleReject}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
