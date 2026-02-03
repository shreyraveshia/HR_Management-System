/**
 * Employee My Leaves Page
 * 
 * Comprehensive leave management with balance cards, apply form, and leave list
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    Calendar,
    Heart,
    Coffee,
    Info,
    Plus,
    X,
    Eye,
    Trash2,
    FileText,
    Upload,
    ChevronLeft,
    ChevronRight,
    Clock,
    CheckCircle,
    XCircle,
    AlertCircle,
    Download,
    Filter,
    Search,
} from 'lucide-react';
import { format, differenceInDays, addDays, isBefore, isAfter, startOfDay } from 'date-fns';
import toast from 'react-hot-toast';

import { leaveService } from '@/services/leaveService';
import { cn } from '@/utils/cn';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// =====================================
// TYPES & SCHEMAS
// =====================================

type LeaveType = 'paid' | 'sick' | 'casual' | 'unpaid';
type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
type TabFilter = 'all' | 'pending' | 'approved' | 'rejected';

interface LeaveBalance {
    type: LeaveType;
    total: number;
    used: number;
    remaining: number;
}

interface Leave {
    _id: string;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    totalDays: number;
    reason: string;
    status: LeaveStatus;
    appliedOn: string;
    adminComments?: string;
    attachment?: string;
}

const applyLeaveSchema = z.object({
    leaveType: z.enum(['paid', 'sick', 'casual', 'unpaid']),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    reason: z.string().min(10, 'Reason must be at least 10 characters'),
}).refine((data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return !isBefore(end, start);
}, {
    message: 'End date must be after or equal to start date',
    path: ['endDate'],
}).refine((data) => {
    const start = new Date(data.startDate);
    const today = startOfDay(new Date());
    return !isBefore(start, today);
}, {
    message: 'Start date cannot be in the past',
    path: ['startDate'],
});

type ApplyLeaveForm = z.infer<typeof applyLeaveSchema>;

// =====================================
// MOCK DATA
// =====================================

const mockBalances: LeaveBalance[] = [
    { type: 'paid', total: 18, used: 6, remaining: 12 },
    { type: 'sick', total: 10, used: 3, remaining: 7 },
    { type: 'casual', total: 12, used: 4, remaining: 8 },
    { type: 'unpaid', total: -1, used: 2, remaining: -1 },
];

const mockLeaves: Leave[] = [
    {
        _id: '1',
        leaveType: 'paid',
        startDate: '2024-02-10',
        endDate: '2024-02-12',
        totalDays: 3,
        reason: 'Family vacation planned for the weekend',
        status: 'approved',
        appliedOn: '2024-02-01',
        adminComments: 'Enjoy your vacation!',
    },
    {
        _id: '2',
        leaveType: 'sick',
        startDate: '2024-02-15',
        endDate: '2024-02-15',
        totalDays: 1,
        reason: 'Not feeling well, need rest',
        status: 'pending',
        appliedOn: '2024-02-14',
    },
    {
        _id: '3',
        leaveType: 'casual',
        startDate: '2024-01-20',
        endDate: '2024-01-22',
        totalDays: 3,
        reason: 'Personal work at hometown',
        status: 'rejected',
        appliedOn: '2024-01-15',
        adminComments: 'Insufficient staffing during this period. Please reschedule.',
    },
    {
        _id: '4',
        leaveType: 'paid',
        startDate: '2024-03-01',
        endDate: '2024-03-05',
        totalDays: 5,
        reason: 'Annual trip with friends',
        status: 'pending',
        appliedOn: '2024-02-20',
    },
];

// =====================================
// CONSTANTS
// =====================================

const LEAVE_TYPE_CONFIG: Record<LeaveType, { label: string; icon: React.ElementType; color: string; bgColor: string }> = {
    paid: { label: 'Paid Leave', icon: Calendar, color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-500/20' },
    sick: { label: 'Sick Leave', icon: Heart, color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-500/20' },
    casual: { label: 'Casual Leave', icon: Coffee, color: 'text-purple-600', bgColor: 'bg-purple-100 dark:bg-purple-500/20' },
    unpaid: { label: 'Unpaid Leave', icon: Info, color: 'text-neutral-600', bgColor: 'bg-neutral-100 dark:bg-neutral-500/20' },
};

const STATUS_CONFIG: Record<LeaveStatus, { label: string; icon: React.ElementType; color: string; bgColor: string }> = {
    pending: { label: 'Pending', icon: Clock, color: 'text-amber-600', bgColor: 'bg-amber-100 dark:bg-amber-500/20' },
    approved: { label: 'Approved', icon: CheckCircle, color: 'text-green-600', bgColor: 'bg-green-100 dark:bg-green-500/20' },
    rejected: { label: 'Rejected', icon: XCircle, color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-500/20' },
    cancelled: { label: 'Cancelled', icon: XCircle, color: 'text-neutral-600', bgColor: 'bg-neutral-100 dark:bg-neutral-500/20' },
};

const ITEMS_PER_PAGE = 6;

// =====================================
// SUB COMPONENTS
// =====================================

function BalanceCard({ balance }: { balance: LeaveBalance }) {
    const config = LEAVE_TYPE_CONFIG[balance.type];
    const Icon = config.icon;
    const isUnlimited = balance.total === -1;
    const percentage = isUnlimited ? 0 : (balance.used / balance.total) * 100;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 shadow-sm"
        >
            <div className="flex items-start justify-between mb-4">
                <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', config.bgColor)}>
                    <Icon className={cn('w-6 h-6', config.color)} />
                </div>
                {!isUnlimited && (
                    <span className="text-sm text-neutral-500 dark:text-neutral-400">
                        {balance.used}/{balance.total} used
                    </span>
                )}
            </div>

            <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                {isUnlimited ? 'Unlimited' : `${balance.remaining} days`}
            </p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                {isUnlimited ? 'Deducted from salary' : 'remaining'}
            </p>

            {!isUnlimited && (
                <div className="mt-4">
                    <div className="h-2 bg-neutral-200 dark:bg-neutral-700 rounded-full overflow-hidden">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className={cn('h-full rounded-full', config.bgColor.replace('bg-', 'bg-').replace('/20', ''))}
                        />
                    </div>
                </div>
            )}

            <p className={cn('text-sm font-medium mt-3', config.color)}>{config.label}</p>
        </motion.div>
    );
}

function LeaveCard({
    leave,
    onView,
    onCancel
}: {
    leave: Leave;
    onView: () => void;
    onCancel: () => void;
}) {
    const typeConfig = LEAVE_TYPE_CONFIG[leave.leaveType];
    const statusConfig = STATUS_CONFIG[leave.status];
    const TypeIcon = typeConfig.icon;
    const StatusIcon = statusConfig.icon;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 shadow-sm hover:shadow-md transition-shadow"
        >
            <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                    {/* Badges */}
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium', typeConfig.bgColor, typeConfig.color)}>
                            <TypeIcon className="w-3.5 h-3.5" />
                            {typeConfig.label}
                        </span>
                        <span className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium', statusConfig.bgColor, statusConfig.color)}>
                            <StatusIcon className="w-3.5 h-3.5" />
                            {statusConfig.label}
                        </span>
                    </div>

                    {/* Date Range */}
                    <p className="text-lg font-semibold text-neutral-900 dark:text-white">
                        {format(new Date(leave.startDate), 'MMM dd')} - {format(new Date(leave.endDate), 'MMM dd, yyyy')}
                    </p>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {leave.totalDays} day{leave.totalDays > 1 ? 's' : ''}
                    </p>

                    {/* Reason */}
                    <p className="text-sm text-neutral-600 dark:text-neutral-300 mt-3 line-clamp-2">
                        {leave.reason}
                    </p>

                    {/* Admin Comments */}
                    {leave.adminComments && (
                        <div className={cn('mt-3 p-3 rounded-xl text-sm', statusConfig.bgColor)}>
                            <p className={cn('text-xs font-semibold mb-1', statusConfig.color)}>Admin Comment:</p>
                            <p className="text-neutral-700 dark:text-neutral-300">{leave.adminComments}</p>
                        </div>
                    )}

                    {/* Applied On */}
                    <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-3">
                        Applied on {format(new Date(leave.appliedOn), 'MMM dd, yyyy')}
                    </p>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 flex-shrink-0">
                    <button
                        onClick={onView}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                    >
                        <Eye className="w-4 h-4" />
                        View
                    </button>
                    {leave.status === 'pending' && (
                        <button
                            onClick={onCancel}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 rounded-lg hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                            Cancel
                        </button>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

function ApplyLeaveModal({
    isOpen,
    onClose,
    balances,
    onSuccess
}: {
    isOpen: boolean;
    onClose: () => void;
    balances: LeaveBalance[];
    onSuccess: (leave: Leave) => void;
}) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [attachment, setAttachment] = useState<File | null>(null);

    const {
        register,
        handleSubmit,
        watch,
        reset,
        formState: { errors },
    } = useForm<ApplyLeaveForm>({
        resolver: zodResolver(applyLeaveSchema),
        defaultValues: {
            leaveType: 'paid',
            startDate: '',
            endDate: '',
            reason: '',
        },
    });

    const startDate = watch('startDate');
    const endDate = watch('endDate');
    const leaveType = watch('leaveType');

    const totalDays = useMemo(() => {
        if (!startDate || !endDate) return 0;
        const days = differenceInDays(new Date(endDate), new Date(startDate)) + 1;
        return days > 0 ? days : 0;
    }, [startDate, endDate]);

    const selectedBalance = balances.find(b => b.type === leaveType);
    const hasInsufficientBalance =
        selectedBalance &&
        selectedBalance.total !== -1 &&
        totalDays > selectedBalance.remaining;

    const requiresAttachment = leaveType === 'sick' && totalDays > 3;

    const onSubmit = async (data: ApplyLeaveForm) => {
        if (hasInsufficientBalance) {
            toast.error('Insufficient leave balance');
            return;
        }

        if (requiresAttachment && !attachment) {
            toast.error('Medical certificate required for sick leave > 3 days');
            return;
        }

        setIsSubmitting(true);
        try {
            const formData = new FormData();
            Object.entries(data).forEach(([key, value]) => {
                formData.append(key, value);
            });
            if (attachment) {
                formData.append('attachment', attachment);
            }

            const response = await leaveService.applyLeave(data); // Using data directly if service supports it, or adapt
            // Actually leaveService.applyLeave expects ApplyLeaveData which might be generic object ok?
            // Checking service definition: applyLeave: (data: ApplyLeaveData) => api.post..., 
            // ApplyLeaveData in service might match our form data.
            // But we need to handle FormData if attachment. 
            // The service seems to use JSON by default for applyLeave? 
            // Wait, LeaveController expects JSON body AND maybe file?
            // Controller: req.body as ApplyLeaveBody.
            // Upload is separate? 
            // Controller: uploadLeaveAttachment is POST /api/leaves/:id/attachment

            // Re-reading helper: 
            // applyLeave handles creating the leave.
            // If attachment, we might need to upload it separately?
            // Controller applyLeave: attachments: attachments || [] (strings).

            // So we submit leave first, then upload attachment if needed.

            const leave = await leaveService.applyLeave({
                ...data,
                attachments: []
            });

            if (attachment && leave.leave?._id) {
                await leaveService.uploadAttachment(leave.leave._id, attachment);
            }

            onSuccess(leave.leave);
            toast.success(`Leave request submitted for ${totalDays} day(s)`);
            reset();
            setAttachment(null);
            onClose();
        } catch (error: any) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Failed to submit leave request');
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
                className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-lg w-full shadow-xl max-h-[90vh] overflow-y-auto"
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Apply for Leave</h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {/* Leave Type */}
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Leave Type
                        </label>
                        <select
                            {...register('leaveType')}
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        >
                            {Object.entries(LEAVE_TYPE_CONFIG).map(([value, config]) => (
                                <option key={value} value={value}>{config.label}</option>
                            ))}
                        </select>
                    </div>

                    {/* Dates */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                Start Date
                            </label>
                            <input
                                {...register('startDate')}
                                type="date"
                                min={format(new Date(), 'yyyy-MM-dd')}
                                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                            {errors.startDate && (
                                <p className="text-red-500 text-sm mt-1">{errors.startDate.message}</p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                End Date
                            </label>
                            <input
                                {...register('endDate')}
                                type="date"
                                min={startDate || format(new Date(), 'yyyy-MM-dd')}
                                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            />
                            {errors.endDate && (
                                <p className="text-red-500 text-sm mt-1">{errors.endDate.message}</p>
                            )}
                        </div>
                    </div>

                    {/* Total Days */}
                    {totalDays > 0 && (
                        <div className={cn(
                            'p-3 rounded-xl',
                            hasInsufficientBalance ? 'bg-red-50 dark:bg-red-500/10' : 'bg-primary-50 dark:bg-primary-500/10'
                        )}>
                            <p className={cn(
                                'font-medium',
                                hasInsufficientBalance ? 'text-red-600 dark:text-red-400' : 'text-primary-600 dark:text-primary-400'
                            )}>
                                {hasInsufficientBalance
                                    ? `Insufficient balance! You need ${totalDays} days but only have ${selectedBalance?.remaining || 0}.`
                                    : `You're applying for ${totalDays} day${totalDays > 1 ? 's' : ''} of ${LEAVE_TYPE_CONFIG[leaveType].label}`
                                }
                            </p>
                        </div>
                    )}

                    {/* Reason */}
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                            Reason
                        </label>
                        <textarea
                            {...register('reason')}
                            rows={3}
                            placeholder="Please provide a reason for your leave..."
                            className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                        />
                        {errors.reason && (
                            <p className="text-red-500 text-sm mt-1">{errors.reason.message}</p>
                        )}
                    </div>

                    {/* Attachment */}
                    {requiresAttachment && (
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                Medical Certificate <span className="text-red-500">*</span>
                            </label>
                            <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-neutral-300 dark:border-neutral-700 rounded-xl cursor-pointer hover:border-primary-500 transition-colors">
                                <Upload className="w-8 h-8 text-neutral-400 mb-2" />
                                <span className="text-sm text-neutral-500 dark:text-neutral-400">
                                    {attachment ? attachment.name : 'Click to upload'}
                                </span>
                                <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                                    className="hidden"
                                />
                            </label>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3 pt-4">
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="submit"
                            disabled={isSubmitting || hasInsufficientBalance}
                            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSubmitting ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>Apply</>
                            )}
                        </motion.button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
}

function ViewLeaveModal({ leave, onClose }: { leave: Leave; onClose: () => void }) {
    const typeConfig = LEAVE_TYPE_CONFIG[leave.leaveType];
    const statusConfig = STATUS_CONFIG[leave.status];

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
                className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-lg w-full shadow-xl"
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Leave Details</h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                <div className="space-y-4">
                    {/* Status */}
                    <div className={cn('flex items-center gap-3 p-4 rounded-xl', statusConfig.bgColor)}>
                        <statusConfig.icon className={cn('w-6 h-6', statusConfig.color)} />
                        <span className={cn('font-semibold', statusConfig.color)}>{statusConfig.label}</span>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                            <p className="text-sm text-neutral-500 dark:text-neutral-400">Leave Type</p>
                            <p className={cn('font-semibold', typeConfig.color)}>{typeConfig.label}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                            <p className="text-sm text-neutral-500 dark:text-neutral-400">Total Days</p>
                            <p className="font-semibold text-neutral-900 dark:text-white">{leave.totalDays} days</p>
                        </div>
                        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                            <p className="text-sm text-neutral-500 dark:text-neutral-400">Start Date</p>
                            <p className="font-semibold text-neutral-900 dark:text-white">
                                {format(new Date(leave.startDate), 'MMM dd, yyyy')}
                            </p>
                        </div>
                        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                            <p className="text-sm text-neutral-500 dark:text-neutral-400">End Date</p>
                            <p className="font-semibold text-neutral-900 dark:text-white">
                                {format(new Date(leave.endDate), 'MMM dd, yyyy')}
                            </p>
                        </div>
                    </div>

                    {/* Reason */}
                    <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-1">Reason</p>
                        <p className="text-neutral-900 dark:text-white">{leave.reason}</p>
                    </div>

                    {/* Timeline */}
                    <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800">
                        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-3">Timeline</p>
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <div className="w-3 h-3 rounded-full bg-primary-500" />
                                <p className="text-sm text-neutral-900 dark:text-white">
                                    Applied on {format(new Date(leave.appliedOn), 'MMM dd, yyyy')}
                                </p>
                            </div>
                            {leave.status !== 'pending' && (
                                <div className="flex items-center gap-3">
                                    <div className={cn(
                                        'w-3 h-3 rounded-full',
                                        leave.status === 'approved' ? 'bg-green-500' : 'bg-red-500'
                                    )} />
                                    <p className="text-sm text-neutral-900 dark:text-white">
                                        {leave.status === 'approved' ? 'Approved' : 'Rejected'}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Admin Comments */}
                    {leave.adminComments && (
                        <div className={cn('p-4 rounded-xl border', statusConfig.bgColor)}>
                            <p className={cn('text-sm font-semibold mb-1', statusConfig.color)}>Admin Comment</p>
                            <p className="text-neutral-700 dark:text-neutral-300">{leave.adminComments}</p>
                        </div>
                    )}

                    {/* Attachment */}
                    {leave.attachment && (
                        <button className="flex items-center gap-2 px-4 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors">
                            <FileText className="w-4 h-4" />
                            <span>View Attachment</span>
                            <Download className="w-4 h-4 ml-auto" />
                        </button>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
}

function CancelConfirmModal({
    onConfirm,
    onClose
}: {
    onConfirm: () => void;
    onClose: () => void;
}) {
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
                className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-sm w-full shadow-xl text-center"
            >
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center">
                    <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-xl font-bold text-neutral-900 dark:text-white mb-2">
                    Cancel Leave Request?
                </h3>
                <p className="text-neutral-500 dark:text-neutral-400 mb-6">
                    Are you sure you want to cancel this leave request? This action cannot be undone.
                </p>
                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-2.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                        No, Keep it
                    </button>
                    <button
                        onClick={onConfirm}
                        className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors"
                    >
                        Yes, Cancel
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function MyLeaves() {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<TabFilter>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [showApplyModal, setShowApplyModal] = useState(false);
    const [selectedLeave, setSelectedLeave] = useState<Leave | null>(null);
    const [leaveToCancel, setLeaveToCancel] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    // Fetch leaves and balances
    const { data: leavesData, isLoading } = useQuery({
        queryKey: ['my-leaves'],
        queryFn: () => leaveService.getMyLeaves()
    });

    const leaves = useMemo(() => (leavesData as any)?.leaves || [], [leavesData]);

    // Transform balance object from API to array for UI
    const balances = useMemo(() => {
        const balanceObj = (leavesData as any)?.leaveBalance;
        if (!balanceObj) return mockBalances; // Fallback to mocks if no data yet

        // Entitlements configuration (matching DB defaults)
        const ENTITLEMENTS = {
            paid: 20,
            sick: 10,
            casual: 12,
            unpaid: -1 // Unlimited
        };

        return Object.entries(balanceObj).map(([type, remaining]) => {
            const total = ENTITLEMENTS[type as keyof typeof ENTITLEMENTS] || 0;
            const isUnlimited = total === -1;

            // For unlimited types (unpaid), calculate used from leaves list ?
            // For now, we only trust 'remaining' from DB. 
            // DB does NOT track 'used' directly.
            // For finite types: Used = Total - Remaining.
            // For infinite types: Used = Count from approved leaves (optional enhancement, kept 0 for now to be safe)

            let used = 0;
            if (!isUnlimited) {
                used = Math.max(0, total - (remaining as number));
            }

            return {
                type: type as LeaveType,
                total,
                used,
                remaining: remaining as number
            };
        });
    }, [leavesData]);

    const filteredLeaves = useMemo(() => {
        let filtered = leaves;

        if (activeTab !== 'all') {
            filtered = filtered.filter((l: Leave) => l.status === activeTab);
        }

        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter((l: Leave) =>
                l.reason.toLowerCase().includes(query) ||
                LEAVE_TYPE_CONFIG[l.leaveType as LeaveType].label.toLowerCase().includes(query)
            );
        }

        return filtered.sort((a: Leave, b: Leave) => new Date(b.appliedOn).getTime() - new Date(a.appliedOn).getTime());
    }, [leaves, activeTab, searchQuery]);

    const paginatedLeaves = filteredLeaves.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const totalPages = Math.ceil(filteredLeaves.length / ITEMS_PER_PAGE);

    const handleNewLeave = () => {
        queryClient.invalidateQueries({ queryKey: ['my-leaves'] });
        queryClient.invalidateQueries({ queryKey: ['leaves'] }); // Invalidate admin list too if possible, but mainly my-leaves
    };

    const cancelMutation = useMutation({
        mutationFn: (id: string) => leaveService.cancelLeave(id),
        onSuccess: () => {
            toast.success('Leave request cancelled');
            queryClient.invalidateQueries({ queryKey: ['my-leaves'] });
            setLeaveToCancel(null);
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Failed to cancel leave');
        }
    });

    const handleCancelLeave = () => {
        if (!leaveToCancel) return;
        cancelMutation.mutate(leaveToCancel);
    };

    const tabCounts = useMemo(() => ({
        all: leaves.length,
        pending: leaves.filter((l: Leave) => l.status === 'pending').length,
        approved: leaves.filter((l: Leave) => l.status === 'approved').length,
        rejected: leaves.filter((l: Leave) => l.status === 'rejected').length,
    }), [leaves]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">
                        My Leaves
                    </h1>
                    <p className="text-neutral-500 dark:text-neutral-400 mt-1">
                        Manage your leave requests and balances
                    </p>
                </div>

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowApplyModal(true)}
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors shadow-lg shadow-primary-500/25"
                >
                    <Plus className="w-5 h-5" />
                    Apply for Leave
                </motion.button>
            </div>

            {/* Balance Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {balances.map((balance, index) => (
                    <motion.div
                        key={balance.type}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                    >
                        <BalanceCard balance={balance} />
                    </motion.div>
                ))}
            </div>

            {/* Tabs & Search */}
            <div className="flex flex-col md:flex-row md:items-center gap-4 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                {/* Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto">
                    {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => { setActiveTab(tab); setCurrentPage(1); }}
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
                                    : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-400'
                            )}>
                                {tabCounts[tab]}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="flex-1 md:max-w-xs ml-auto">
                    <div className="flex items-center gap-2 px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                        <Search className="w-4 h-4 text-neutral-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search leaves..."
                            className="bg-transparent border-none outline-none text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 w-full"
                        />
                    </div>
                </div>
            </div>

            {/* Leaves List */}
            <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                    {paginatedLeaves.length > 0 ? (
                        paginatedLeaves.map((leave) => (
                            <LeaveCard
                                key={leave._id}
                                leave={leave}
                                onView={() => setSelectedLeave(leave)}
                                onCancel={() => setLeaveToCancel(leave._id)}
                            />
                        ))
                    ) : (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-center py-16 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800"
                        >
                            <Calendar className="w-16 h-16 text-neutral-300 dark:text-neutral-600 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                                No leaves found
                            </h3>
                            <p className="text-neutral-500 dark:text-neutral-400 mb-6">
                                {activeTab === 'all'
                                    ? "You haven't applied for any leaves yet"
                                    : `No ${activeTab} leave requests`
                                }
                            </p>
                            <button
                                onClick={() => setShowApplyModal(true)}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                Apply for Leave
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredLeaves.length)} of {filteredLeaves.length}
                    </p>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                            <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={cn(
                                    'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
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
                            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Modals */}
            <AnimatePresence>
                {showApplyModal && (
                    <ApplyLeaveModal
                        isOpen={showApplyModal}
                        onClose={() => setShowApplyModal(false)}
                        balances={balances}
                        onSuccess={handleNewLeave}
                    />
                )}
                {selectedLeave && (
                    <ViewLeaveModal
                        leave={selectedLeave}
                        onClose={() => setSelectedLeave(null)}
                    />
                )}
                {leaveToCancel && (
                    <CancelConfirmModal
                        onConfirm={handleCancelLeave}
                        onClose={() => setLeaveToCancel(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
