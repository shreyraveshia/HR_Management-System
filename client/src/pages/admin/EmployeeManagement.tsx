/**
 * Employee Management Page
 * 
 * Comprehensive employee management with data table, filters, and CRUD operations
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Search,
    UserPlus,
    MoreVertical,
    Eye,
    Edit,
    Trash2,
    Calendar,
    Briefcase,
    Download,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    ChevronDown,
    X,
    Users,
    Mail,
    Phone,
    Building2,
    AlertCircle,
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

import { cn } from '@/utils/cn';
import * as employeeService from '@/services/employee.service';
import { TableRowSkeleton, EmptyState, ErrorState } from '@/components/common';

// =====================================
// TYPES & SCHEMAS
// =====================================

interface Employee {
    _id: string;
    employeeId: string;
    email: string;
    role: 'employee' | 'hr' | 'admin';
    isActive: boolean;
    profilePicture?: string;
    personalDetails: {
        firstName: string;
        lastName: string;
        phone?: string;
        dateOfBirth?: string;
        gender?: 'male' | 'female' | 'other';
        address?: {
            street?: string;
            city?: string;
            state?: string;
            pincode?: string;
            country?: string;
        };
    };
    jobDetails: {
        department: string;
        designation: string;
        joiningDate: string;
        employmentType: 'full-time' | 'part-time' | 'contract' | 'intern';
        shift: 'morning' | 'evening' | 'night' | 'flexible';
    };
}

type SortField = 'name' | 'employeeId' | 'department' | 'joiningDate';
type SortDirection = 'asc' | 'desc';

const employeeSchema = z.object({
    employeeId: z.string().min(1, 'Employee ID is required').regex(/^EMP\d{3,}$/, 'Format: EMP followed by 3+ digits'),
    email: z.string().email('Invalid email format'),
    password: z.string().min(8, 'Password must be at least 8 characters').optional(),
    role: z.enum(['employee', 'hr', 'admin']),
    personalDetails: z.object({
        firstName: z.string().min(1, 'First name is required'),
        lastName: z.string().min(1, 'Last name is required'),
        phone: z.string().optional(),
        dateOfBirth: z.string().optional(),
        gender: z.enum(['male', 'female', 'other']).optional(),
        address: z.object({
            street: z.string().optional(),
            city: z.string().optional(),
            state: z.string().optional(),
            pincode: z.string().optional(),
            country: z.string().optional(),
        }).optional(),
    }),
    jobDetails: z.object({
        department: z.string().min(1, 'Department is required'),
        designation: z.string().min(1, 'Designation is required'),
        joiningDate: z.string().min(1, 'Joining date is required'),
        employmentType: z.enum(['full-time', 'part-time', 'contract', 'intern']),
        shift: z.enum(['morning', 'evening', 'night', 'flexible']),
    }),
});

type EmployeeForm = z.infer<typeof employeeSchema>;

// =====================================
// MOCK DATA
// =====================================

const DEPARTMENTS = ['Engineering', 'HR', 'Sales', 'Marketing', 'Finance', 'Operations'];

// =====================================
// CONSTANTS
// =====================================

const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100];

const ROLE_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
    employee: { label: 'Employee', color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-500/20' },
    hr: { label: 'HR', color: 'text-purple-600', bgColor: 'bg-purple-100 dark:bg-purple-500/20' },
    admin: { label: 'Admin', color: 'text-amber-600', bgColor: 'bg-amber-100 dark:bg-amber-500/20' },
};

// =====================================
// SUB COMPONENTS
// =====================================

function Badge({
    children,
    variant = 'default'
}: {
    children: React.ReactNode;
    variant?: 'default' | 'success' | 'danger' | 'warning' | 'info';
}) {
    const variants = {
        default: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
        success: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400',
        danger: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400',
        warning: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400',
        info: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400',
    };

    return (
        <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium', variants[variant])}>
            {children}
        </span>
    );
}

function EmployeeModal({
    isOpen,
    onClose,
    employee,
    onSuccess
}: {
    isOpen: boolean;
    onClose: () => void;
    employee: Employee | null;
    onSuccess: (employee: Employee) => void;
}) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isEditing = !!employee;

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<EmployeeForm>({
        resolver: zodResolver(employeeSchema),
        defaultValues: employee ? {
            employeeId: employee.employeeId,
            email: employee.email,
            role: employee.role,
            personalDetails: employee.personalDetails,
            jobDetails: employee.jobDetails,
        } : {
            role: 'employee',
            jobDetails: {
                employmentType: 'full-time',
                shift: 'morning',
            },
        },
    });

    const onSubmit = async (data: EmployeeForm) => {
        setIsSubmitting(true);
        try {
            if (isEditing) {
                // Update existing employee
                const updateData = {
                    personalDetails: data.personalDetails,
                    jobDetails: data.jobDetails,
                    role: data.role,
                };
                const result = await employeeService.updateEmployee(employee._id, updateData);
                toast.success('Employee updated successfully');
                onSuccess(result.user);
            } else {
                // Create new employee (requires password for new employees)
                if (!data.password) {
                    toast.error('Password is required for new employees');
                    setIsSubmitting(false);
                    return;
                }
                const result = await employeeService.createEmployee(data as employeeService.CreateEmployeeData);
                toast.success('Employee created successfully! Welcome email sent.');
                onSuccess(result.user);
            }
            reset();
            // Small delay to ensure toast is visible before modal closes
            await new Promise(resolve => setTimeout(resolve, 100));
            onClose();
        } catch (error: any) {
            // Error is already handled by API interceptor with toast
            console.error('Employee operation failed:', error);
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
                className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-2xl w-full shadow-xl max-h-[90vh] overflow-y-auto"
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                        {isEditing ? 'Edit Employee' : 'Add New Employee'}
                    </h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    {/* Basic Info */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-neutral-900 dark:text-white border-b border-neutral-200 dark:border-neutral-700 pb-2">
                            Basic Information
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Employee ID *
                                </label>
                                <input
                                    {...register('employeeId')}
                                    placeholder="EMP001"
                                    disabled={isEditing}
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
                                />
                                {errors.employeeId && <p className="text-red-500 text-sm mt-1">{errors.employeeId.message}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Email *
                                </label>
                                <input
                                    {...register('email')}
                                    type="email"
                                    placeholder="john@example.com"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                />
                                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
                            </div>
                            {!isEditing && (
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                        Password *
                                    </label>
                                    <input
                                        {...register('password')}
                                        type="password"
                                        placeholder="Min 8 characters"
                                        className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                    />
                                    {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>}
                                </div>
                            )}
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Role *
                                </label>
                                <select
                                    {...register('role')}
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                >
                                    <option value="employee">Employee</option>
                                    <option value="hr">HR</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Personal Details */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-neutral-900 dark:text-white border-b border-neutral-200 dark:border-neutral-700 pb-2">
                            Personal Details
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    First Name *
                                </label>
                                <input
                                    {...register('personalDetails.firstName')}
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                />
                                {errors.personalDetails?.firstName && <p className="text-red-500 text-sm mt-1">{errors.personalDetails.firstName.message}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Last Name *
                                </label>
                                <input
                                    {...register('personalDetails.lastName')}
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                />
                                {errors.personalDetails?.lastName && <p className="text-red-500 text-sm mt-1">{errors.personalDetails.lastName.message}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Phone
                                </label>
                                <input
                                    {...register('personalDetails.phone')}
                                    type="tel"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Date of Birth
                                </label>
                                <input
                                    {...register('personalDetails.dateOfBirth')}
                                    type="date"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Gender
                                </label>
                                <select
                                    {...register('personalDetails.gender')}
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                >
                                    <option value="">Select</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Job Details */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-neutral-900 dark:text-white border-b border-neutral-200 dark:border-neutral-700 pb-2">
                            Job Information
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Department *
                                </label>
                                <select
                                    {...register('jobDetails.department')}
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                >
                                    <option value="">Select</option>
                                    {DEPARTMENTS.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                                </select>
                                {errors.jobDetails?.department && <p className="text-red-500 text-sm mt-1">{errors.jobDetails.department.message}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Designation *
                                </label>
                                <input
                                    {...register('jobDetails.designation')}
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                />
                                {errors.jobDetails?.designation && <p className="text-red-500 text-sm mt-1">{errors.jobDetails.designation.message}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Joining Date *
                                </label>
                                <input
                                    {...register('jobDetails.joiningDate')}
                                    type="date"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                />
                                {errors.jobDetails?.joiningDate && <p className="text-red-500 text-sm mt-1">{errors.jobDetails.joiningDate.message}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Employment Type *
                                </label>
                                <select
                                    {...register('jobDetails.employmentType')}
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                >
                                    <option value="full-time">Full-time</option>
                                    <option value="part-time">Part-time</option>
                                    <option value="contract">Contract</option>
                                    <option value="intern">Intern</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                                    Shift *
                                </label>
                                <select
                                    {...register('jobDetails.shift')}
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                                >
                                    <option value="morning">Morning</option>
                                    <option value="evening">Evening</option>
                                    <option value="night">Night</option>
                                    <option value="flexible">Flexible</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-700">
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
                                <>{isEditing ? 'Update' : 'Add'} Employee</>
                            )}
                        </motion.button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
}

function ViewEmployeeModal({ employee, onClose }: { employee: Employee; onClose: () => void }) {
    const roleConfig = ROLE_CONFIG[employee.role];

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
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Employee Details</h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800">
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                {/* Profile Header */}
                <div className="flex items-center gap-4 mb-6 p-4 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-xl font-bold">
                        {employee.personalDetails.firstName[0]}{employee.personalDetails.lastName[0]}
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
                            {employee.personalDetails.firstName} {employee.personalDetails.lastName}
                        </h3>
                        <p className="text-neutral-500 dark:text-neutral-400">
                            {employee.jobDetails.designation}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                            <Badge variant={employee.isActive ? 'success' : 'danger'}>
                                {employee.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                            <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', roleConfig.bgColor, roleConfig.color)}>
                                {roleConfig.label}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Details Grid */}
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <Building2 className="w-5 h-5 text-neutral-400" />
                            <div>
                                <p className="text-xs text-neutral-500">Employee ID</p>
                                <p className="font-medium text-neutral-900 dark:text-white font-mono">{employee.employeeId}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <Mail className="w-5 h-5 text-neutral-400" />
                            <div>
                                <p className="text-xs text-neutral-500">Email</p>
                                <p className="font-medium text-neutral-900 dark:text-white text-sm truncate">{employee.email}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <Phone className="w-5 h-5 text-neutral-400" />
                            <div>
                                <p className="text-xs text-neutral-500">Phone</p>
                                <p className="font-medium text-neutral-900 dark:text-white">{employee.personalDetails.phone || '-'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <Briefcase className="w-5 h-5 text-neutral-400" />
                            <div>
                                <p className="text-xs text-neutral-500">Department</p>
                                <p className="font-medium text-neutral-900 dark:text-white">{employee.jobDetails.department}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <Calendar className="w-5 h-5 text-neutral-400" />
                            <div>
                                <p className="text-xs text-neutral-500">Joining Date</p>
                                <p className="font-medium text-neutral-900 dark:text-white">
                                    {format(new Date(employee.jobDetails.joiningDate), 'MMM dd, yyyy')}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <Users className="w-5 h-5 text-neutral-400" />
                            <div>
                                <p className="text-xs text-neutral-500">Employment Type</p>
                                <p className="font-medium text-neutral-900 dark:text-white capitalize">{employee.jobDetails.employmentType}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
}

function DeleteConfirmModal({
    employee,
    onConfirm,
    onClose
}: {
    employee: Employee;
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
                <h3 className="text-xl font-bold text-neutral-900 dark:text-white mb-2">Delete Employee?</h3>
                <p className="text-neutral-500 dark:text-neutral-400 mb-6">
                    This will permanently delete <span className="font-semibold text-neutral-900 dark:text-white">
                        {employee.personalDetails.firstName} {employee.personalDetails.lastName}
                    </span>'s account and all associated data.
                </p>
                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-2.5 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700"
                    >
                        Delete
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function EmployeeManagement() {
    const queryClient = useQueryClient();

    // Filters and pagination state
    const [searchQuery, setSearchQuery] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('all');
    const [roleFilter, setRoleFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [sortField, setSortField] = useState<SortField>('name');
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    // Modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
    const [viewingEmployee, setViewingEmployee] = useState<Employee | null>(null);
    const [deletingEmployee, setDeletingEmployee] = useState<Employee | null>(null);
    const [showActionsMenu, setShowActionsMenu] = useState<string | null>(null);

    // Fetch employees with React Query
    const {
        data: employeesData,
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery({
        queryKey: ['employees', {
            page: currentPage,
            limit: itemsPerPage,
            search: searchQuery,
            department: departmentFilter !== 'all' ? departmentFilter : undefined,
            role: roleFilter !== 'all' ? roleFilter : undefined,
            status: statusFilter !== 'all' ? statusFilter : undefined,
            sortBy: sortField === 'name' ? 'personalDetails.firstName' : sortField,
            order: sortDirection,
        }],
        queryFn: () => employeeService.getAllEmployees({
            page: currentPage,
            limit: itemsPerPage,
            search: searchQuery,
            department: departmentFilter !== 'all' ? departmentFilter : undefined,
            role: roleFilter !== 'all' ? roleFilter : undefined,
            status: statusFilter !== 'all' ? statusFilter : undefined,
            sortBy: sortField === 'name' ? 'personalDetails.firstName' : sortField,
            order: sortDirection,
        }),
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: string) => employeeService.deleteEmployee(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['employees'] });
            toast.success('Employee deleted successfully');
            setDeletingEmployee(null);
        },
        onError: (error: any) => {
            console.error('Delete failed:', error);
        },
    });

    const employees = employeesData?.users || [];
    const pagination = employeesData?.pagination;

    // Filtering and sorting (now done on backend, but keep for client-side refinement if needed)
    const filteredEmployees = useMemo(() => {
        return employees; // Backend handles filtering now
    }, [employees]);

    // Pagination
    const totalPages = pagination?.pages || 1;
    const paginatedEmployees = filteredEmployees;

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
        setCurrentPage(1);
    };

    const getSortIcon = (field: SortField) => {
        if (sortField !== field) return null;
        return sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />;
    };

    const handleSelectAll = () => {
        if (selectedIds.length === paginatedEmployees.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(paginatedEmployees.map(e => e._id));
        }
    };

    const handleSelectRow = (id: string) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const clearFilters = () => {
        setSearchQuery('');
        setDepartmentFilter('all');
        setRoleFilter('all');
        setStatusFilter('all');
        setCurrentPage(1);
    };

    const hasFilters = searchQuery || departmentFilter !== 'all' || roleFilter !== 'all' || statusFilter !== 'all';

    const handleAddEmployee = () => {
        queryClient.invalidateQueries({ queryKey: ['employees'] });
        setCurrentPage(1);
    };

    const handleUpdateEmployee = () => {
        queryClient.invalidateQueries({ queryKey: ['employees'] });
    };

    const handleDeleteEmployee = () => {
        if (deletingEmployee) {
            deleteMutation.mutate(deletingEmployee._id);
        }
    };

    const handleExport = () => {
        const data = (selectedIds.length > 0
            ? employees.filter(e => selectedIds.includes(e._id))
            : filteredEmployees
        );

        const csv = [
            ['Employee ID', 'Name', 'Email', 'Department', 'Designation', 'Role', 'Status'],
            ...data.map(e => [
                e.employeeId,
                `${e.personalDetails.firstName} ${e.personalDetails.lastName}`,
                e.email,
                e.jobDetails.department,
                e.jobDetails.designation,
                e.role,
                e.isActive ? 'Active' : 'Inactive',
            ])
        ].map(row => row.join(',')).join('\n');

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Employees_${format(new Date(), 'yyyy-MM-dd')}.csv`;
        a.click();
        toast.success('Exported successfully');
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">
                        Employee Management
                    </h1>
                    <p className="text-neutral-500 dark:text-neutral-400 mt-1">
                        Manage all employees and their details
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
                        onClick={() => { setEditingEmployee(null); setIsModalOpen(true); }}
                        className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 shadow-lg shadow-primary-500/25"
                    >
                        <UserPlus className="w-5 h-5" />
                        Add Employee
                    </motion.button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4 p-4 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800">
                <div className="flex-1 min-w-[250px]">
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-neutral-100 dark:bg-neutral-800 rounded-xl">
                        <Search className="w-4 h-4 text-neutral-400" />
                        <input
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                            placeholder="Search by name, email, or ID..."
                            className="bg-transparent border-none outline-none text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 w-full"
                        />
                    </div>
                </div>

                <select
                    value={departmentFilter}
                    onChange={(e) => { setDepartmentFilter(e.target.value); setCurrentPage(1); }}
                    className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm"
                >
                    <option value="all">All Departments</option>
                    {DEPARTMENTS.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                </select>

                <select
                    value={roleFilter}
                    onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
                    className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm"
                >
                    <option value="all">All Roles</option>
                    <option value="employee">Employee</option>
                    <option value="hr">HR</option>
                    <option value="admin">Admin</option>
                </select>

                <select
                    value={statusFilter}
                    onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                    className="px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-sm"
                >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>

                {hasFilters && (
                    <button
                        onClick={clearFilters}
                        className="flex items-center gap-2 px-4 py-2.5 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                    >
                        <X className="w-4 h-4" />
                        Clear
                    </button>
                )}
            </div>

            {/* Bulk Actions */}
            <AnimatePresence>
                {selectedIds.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex items-center gap-4 p-4 bg-primary-50 dark:bg-primary-500/10 rounded-xl border border-primary-200 dark:border-primary-500/20"
                    >
                        <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                            {selectedIds.length} selected
                        </span>
                        <button
                            onClick={handleExport}
                            className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            Export Selected
                        </button>
                        <button
                            onClick={() => setSelectedIds([])}
                            className="ml-auto text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                        >
                            Clear Selection
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Data Table */}
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-neutral-50 dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700">
                            <tr>
                                <th className="w-12 px-4 py-3">
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.length === paginatedEmployees.length && paginatedEmployees.length > 0}
                                        onChange={handleSelectAll}
                                        className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                                    />
                                </th>
                                <th
                                    onClick={() => handleSort('name')}
                                    className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                >
                                    <div className="flex items-center gap-1">
                                        Name {getSortIcon('name')}
                                    </div>
                                </th>
                                <th
                                    onClick={() => handleSort('employeeId')}
                                    className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                >
                                    <div className="flex items-center gap-1">
                                        Employee ID {getSortIcon('employeeId')}
                                    </div>
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">
                                    Email
                                </th>
                                <th
                                    onClick={() => handleSort('department')}
                                    className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                >
                                    <div className="flex items-center gap-1">
                                        Department {getSortIcon('department')}
                                    </div>
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">
                                    Role
                                </th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">
                                    Status
                                </th>
                                <th className="px-4 py-3 text-right text-sm font-semibold text-neutral-900 dark:text-white">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                            {isLoading ? (
                                // Loading skeletons
                                Array.from({ length: itemsPerPage }).map((_, i) => (
                                    <TableRowSkeleton key={i} columns={8} />
                                ))
                            ) : isError ? (
                                // Error state
                                <tr>
                                    <td colSpan={8} className="px-4 py-16">
                                        <ErrorState
                                            error={error}
                                            message="Failed to load employees"
                                            onRetry={refetch}
                                        />
                                    </td>
                                </tr>
                            ) : paginatedEmployees.length === 0 ? (
                                // Empty state
                                <tr>
                                    <td colSpan={8} className="px-4 py-16">
                                        <EmptyState
                                            icon={Users}
                                            title="No employees found"
                                            description={hasFilters ? 'Try adjusting your filters' : 'Add your first employee to get started'}
                                            action={!hasFilters ? () => { setEditingEmployee(null); setIsModalOpen(true); } : undefined}
                                            actionLabel="Add Employee"
                                        />
                                    </td>
                                </tr>
                            ) : (
                                paginatedEmployees.map((employee) => {
                                    const roleConfig = ROLE_CONFIG[employee.role];
                                    return (
                                        <tr key={employee._id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                                            <td className="px-4 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.includes(employee._id)}
                                                    onChange={() => handleSelectRow(employee._id)}
                                                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                                                />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-sm font-semibold overflow-hidden">
                                                        {employee.profilePicture ? (
                                                            <img src={employee.profilePicture} alt="" className="w-full h-full object-cover" />
                                                        ) : (
                                                            <span>{employee.personalDetails.firstName[0]}{employee.personalDetails.lastName[0]}</span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-neutral-900 dark:text-white">
                                                            {employee.personalDetails.firstName} {employee.personalDetails.lastName}
                                                        </p>
                                                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                                                            {employee.jobDetails.designation}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="font-mono text-sm text-neutral-600 dark:text-neutral-400">
                                                    {employee.employeeId}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-sm text-neutral-600 dark:text-neutral-400">
                                                    {employee.email}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge>{employee.jobDetails.department}</Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium', roleConfig.bgColor, roleConfig.color)}>
                                                    {roleConfig.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge variant={employee.isActive ? 'success' : 'danger'}>
                                                    {employee.isActive ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 text-right relative">
                                                <button
                                                    onClick={() => setShowActionsMenu(showActionsMenu === employee._id ? null : employee._id)}
                                                    className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                                >
                                                    <MoreVertical className="w-4 h-4 text-neutral-500" />
                                                </button>
                                                <AnimatePresence>
                                                    {showActionsMenu === employee._id && (
                                                        <motion.div
                                                            initial={{ opacity: 0, y: 10 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, y: 10 }}
                                                            className="absolute right-4 top-full mt-1 z-10 w-48 bg-white dark:bg-neutral-800 rounded-xl shadow-lg border border-neutral-200 dark:border-neutral-700 overflow-hidden"
                                                        >
                                                            <button
                                                                onClick={() => { setViewingEmployee(employee); setShowActionsMenu(null); }}
                                                                className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                                            >
                                                                <Eye className="w-4 h-4" /> View Details
                                                            </button>
                                                            <button
                                                                onClick={() => { setEditingEmployee(employee); setIsModalOpen(true); setShowActionsMenu(null); }}
                                                                className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                                                            >
                                                                <Edit className="w-4 h-4" /> Edit
                                                            </button>
                                                            <button
                                                                onClick={() => { setDeletingEmployee(employee); setShowActionsMenu(null); }}
                                                                className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                                                            >
                                                                <Trash2 className="w-4 h-4" /> Delete
                                                            </button>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {!isLoading && pagination && pagination.total > 0 && (
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 border-t border-neutral-200 dark:border-neutral-800">
                        <div className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
                            <span>Show</span>
                            <select
                                value={itemsPerPage}
                                onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                                className="px-2 py-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white"
                            >
                                {ITEMS_PER_PAGE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                            </select>
                            <span>of {pagination.total} employees</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                let pageNum = i + 1;
                                if (totalPages > 5) {
                                    if (currentPage > 3) pageNum = currentPage - 2 + i;
                                    if (currentPage > totalPages - 2) pageNum = totalPages - 4 + i;
                                }
                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => setCurrentPage(pageNum)}
                                        className={cn(
                                            'w-8 h-8 rounded-lg text-sm font-medium',
                                            pageNum === currentPage
                                                ? 'bg-primary-600 text-white'
                                                : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                                        )}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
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

            {/* Click Outside Handler for Actions Menu */}
            {showActionsMenu && (
                <div className="fixed inset-0 z-0" onClick={() => setShowActionsMenu(null)} />
            )}

            {/* Modals */}
            <AnimatePresence>
                {isModalOpen && (
                    <EmployeeModal
                        isOpen={isModalOpen}
                        onClose={() => { setIsModalOpen(false); setEditingEmployee(null); }}
                        employee={editingEmployee}
                        onSuccess={editingEmployee ? handleUpdateEmployee : handleAddEmployee}
                    />
                )}
                {viewingEmployee && (
                    <ViewEmployeeModal
                        employee={viewingEmployee}
                        onClose={() => setViewingEmployee(null)}
                    />
                )}
                {deletingEmployee && (
                    <DeleteConfirmModal
                        employee={deletingEmployee}
                        onConfirm={handleDeleteEmployee}
                        onClose={() => setDeletingEmployee(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
