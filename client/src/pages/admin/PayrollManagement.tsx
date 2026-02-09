/**
 * Admin Payroll Management Page
 * Comprehensive payroll management with salary records, payments, and reports
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus,
    Download,
    CheckCircle,
    Eye,
    Edit,
    Trash2,
    X,
    MoreVertical,
    IndianRupee,
    Clock,
    TrendingUp,
    ChevronLeft,
    ChevronRight,
    Search,
    Filter
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

import { cn } from '@/utils/cn';
import salaryService from '@/services/salaryService';
import type { SalaryRecord, CreateSalaryData, SalaryComponents, SalaryDeductions } from '@/services/salaryService';
import * as employeeService from '@/services/employee.service';
import { TableRowSkeleton, EmptyState, ErrorState } from '@/components/common';

// =====================================
// TYPES & SCHEMAS
// =====================================

const salarySchema = z.object({
    employeeId: z.string().min(1, 'Employee required'),
    month: z.number().min(1).max(12),
    year: z.number().min(2020).max(2030),
    basicSalary: z.number().min(0),
    houseRentAllowance: z.number().min(0),
    medicalAllowance: z.number().min(0),
    transportAllowance: z.number().min(0),
    otherAllowances: z.number().min(0),
    providentFund: z.number().min(0),
    professionalTax: z.number().min(0),
    incomeTax: z.number().min(0),
    otherDeductions: z.number().min(0),
    remarks: z.string().optional(),
});

type SalaryFormData = z.infer<typeof salarySchema>;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DEPARTMENTS = ['Engineering', 'HR', 'Sales', 'Marketing', 'Finance', 'Operations'];

const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
    pending: { label: 'Pending', color: 'text-amber-600', bgColor: 'bg-amber-100 dark:bg-amber-500/20' },
    processed: { label: 'Processed', color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-500/20' },
    paid: { label: 'Paid', color: 'text-green-600', bgColor: 'bg-green-100 dark:bg-green-500/20' },
};

// =====================================
// SUB COMPONENTS
// =====================================

function SummaryCard({ title, value, subtitle, icon: Icon, gradient }: {
    title: string; value: string; subtitle?: string; icon: React.ElementType; gradient: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn('rounded-2xl p-5 text-white', gradient)}
        >
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm text-white/80">{title}</p>
                    <p className="text-2xl font-bold mt-1">{value}</p>
                    {subtitle && <p className="text-sm text-white/70 mt-1">{subtitle}</p>}
                </div>
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                </div>
            </div>
        </motion.div>
    );
}

function SalaryModal({ isOpen, onClose, employees, editingRecord }: {
    isOpen: boolean; onClose: () => void; employees: any[]; editingRecord: SalaryRecord | null;
}) {
    const queryClient = useQueryClient();
    const isEditing = !!editingRecord;

    const { register, handleSubmit, watch, formState: { errors } } = useForm<SalaryFormData>({
        resolver: zodResolver(salarySchema),
        defaultValues: editingRecord ? {
            employeeId: editingRecord.userId._id,
            month: editingRecord.month,
            year: editingRecord.year,
            basicSalary: editingRecord.components.basicSalary,
            houseRentAllowance: editingRecord.components.houseRentAllowance,
            medicalAllowance: editingRecord.components.medicalAllowance,
            transportAllowance: editingRecord.components.transportAllowance,
            otherAllowances: editingRecord.components.otherAllowances,
            providentFund: editingRecord.deductions.providentFund,
            professionalTax: editingRecord.deductions.professionalTax,
            incomeTax: editingRecord.deductions.incomeTax,
            otherDeductions: editingRecord.deductions.otherDeductions,
            remarks: editingRecord.remarks,
        } : {
            month: new Date().getMonth() + 1,
            year: new Date().getFullYear(),
            basicSalary: 0,
            houseRentAllowance: 0,
            medicalAllowance: 0,
            transportAllowance: 0,
            otherAllowances: 0,
            providentFund: 0,
            professionalTax: 200,
            incomeTax: 0,
            otherDeductions: 0
        },
    });

    const createMutation = useMutation({
        mutationFn: (data: CreateSalaryData) => salaryService.createSalary(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['salaries'] });
            toast.success('Salary record created');
            onClose();
        },
        onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to create salary')
    });

    const updateMutation = useMutation({
        mutationFn: (data: any) => salaryService.updateSalary(editingRecord!._id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['salaries'] });
            toast.success('Salary updated');
            onClose();
        },
        onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to update salary')
    });

    const values = watch();
    const grossSalary = (values.basicSalary || 0) + (values.houseRentAllowance || 0) + (values.medicalAllowance || 0) + (values.transportAllowance || 0) + (values.otherAllowances || 0);
    const totalDeductions = (values.providentFund || 0) + (values.professionalTax || 0) + (values.incomeTax || 0) + (values.otherDeductions || 0);
    const netSalary = grossSalary - totalDeductions;

    const onSubmit = (data: SalaryFormData) => {
        const payload = {
            userId: data.employeeId,
            month: data.month,
            year: data.year,
            components: {
                basicSalary: data.basicSalary,
                houseRentAllowance: data.houseRentAllowance,
                medicalAllowance: data.medicalAllowance,
                transportAllowance: data.transportAllowance,
                otherAllowances: data.otherAllowances
            },
            deductions: {
                providentFund: data.providentFund,
                professionalTax: data.professionalTax,
                incomeTax: data.incomeTax,
                otherDeductions: data.otherDeductions
            },
            remarks: data.remarks
        };

        if (isEditing) {
            updateMutation.mutate(payload);
        } else {
            createMutation.mutate(payload);
        }
    };

    const isSubmitting = createMutation.isPending || updateMutation.isPending;

    if (!isOpen) return null;

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} onClick={e => e.stopPropagation()} className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">{isEditing ? 'Edit Salary' : 'Create Salary Record'}</h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"><X className="w-5 h-5 text-neutral-500" /></button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    {!isEditing && (
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Employee *</label>
                            <select
                                {...register('employeeId')}
                                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500"
                            >
                                <option value="">Select Employee</option>
                                {employees && employees.length > 0 ? (
                                    employees.map(emp => (
                                        <option key={emp._id} value={emp._id}>
                                            {emp.personalDetails?.firstName} {emp.personalDetails?.lastName} ({emp.employeeId})
                                        </option>
                                    ))
                                ) : (
                                    <option disabled>No employees found</option>
                                )}
                            </select>
                            {errors.employeeId && <p className="text-red-500 text-sm mt-1">{errors.employeeId.message}</p>}
                            {(!employees || employees.length === 0) && (
                                <p className="text-amber-500 text-xs mt-1 italic">
                                    Tip: Ensure employees are registered in Employee Management.
                                </p>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Month</label>
                            <select {...register('month', { valueAsNumber: true })} className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800">
                                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Year</label>
                            <select {...register('year', { valueAsNumber: true })} className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800">
                                {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-semibold text-neutral-900 dark:text-white mb-3">Salary Components</h3>
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { name: 'basicSalary', label: 'Basic Salary' },
                                { name: 'houseRentAllowance', label: 'HRA' },
                                { name: 'medicalAllowance', label: 'Medical' },
                                { name: 'transportAllowance', label: 'Transport' },
                                { name: 'otherAllowances', label: 'Other' }
                            ].map(f => (
                                <div key={f.name}>
                                    <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">{f.label}</label>
                                    <input type="number" {...register(f.name as any, { valueAsNumber: true })} className="w-full px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800" />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h3 className="font-semibold text-neutral-900 dark:text-white mb-3">Deductions</h3>
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { name: 'providentFund', label: 'PF' },
                                { name: 'professionalTax', label: 'Prof. Tax' },
                                { name: 'incomeTax', label: 'Income Tax' },
                                { name: 'otherDeductions', label: 'Other' }
                            ].map(f => (
                                <div key={f.name}>
                                    <label className="block text-sm text-neutral-600 dark:text-neutral-400 mb-1">{f.label}</label>
                                    <input type="number" {...register(f.name as any, { valueAsNumber: true })} className="w-full px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800" />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                        <h3 className="font-semibold mb-3">Summary</h3>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between"><span>Gross Salary</span><span className="font-semibold">₹{grossSalary.toLocaleString('en-IN')}</span></div>
                            <div className="flex justify-between text-red-600"><span>Deductions</span><span>-₹{totalDeductions.toLocaleString('en-IN')}</span></div>
                            <div className="border-t pt-2 flex justify-between text-lg font-bold"><span>Net Salary</span><span className="text-green-600">₹{netSalary.toLocaleString('en-IN')}</span></div>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-neutral-300 dark:border-neutral-700 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800">Cancel</button>
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={isSubmitting} className="flex-1 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 disabled:opacity-50">
                            {isSubmitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" /> : isEditing ? 'Update' : 'Create'}
                        </motion.button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
}

function MarkPaidModal({ salary, onClose }: { salary: SalaryRecord; onClose: () => void }) {
    const [method, setMethod] = useState('bank-transfer');
    const [txnId, setTxnId] = useState('');
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: (data: { paymentMethod: string; transactionId?: string }) => salaryService.markAsPaid(salary._id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['salaries'] });
            toast.success('Marked as paid');
            onClose();
        },
        onError: (error: any) => toast.error(error.response?.data?.message || 'Failed to update status')
    });

    const handleConfirm = () => {
        mutation.mutate({ paymentMethod: method, transactionId: txnId });
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} onClick={e => e.stopPropagation()} className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-md w-full shadow-xl">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Mark as Paid</h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"><X className="w-5 h-5" /></button>
                </div>
                <p className="text-neutral-600 dark:text-neutral-400 mb-4">Record payment for {salary.userId.personalDetails.firstName}'s salary.</p>

                <div className="space-y-4 mb-4">
                    <div><label className="block text-sm font-medium mb-1">Payment Method</label><select value={method} onChange={e => setMethod(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800"><option value="bank-transfer">Bank Transfer</option><option value="cheque">Cheque</option><option value="cash">Cash</option></select></div>
                    <div><label className="block text-sm font-medium mb-1">Transaction ID</label><input type="text" value={txnId} onChange={e => setTxnId(e.target.value)} placeholder="Enter transaction ID" className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800" /></div>
                </div>

                <div className="p-4 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl mb-4">
                    <div className="flex items-start gap-3"><ChatIconInfo className="w-5 h-5 text-blue-600 flex-shrink-0" /><div><p className="font-medium text-blue-900 dark:text-blue-100">Payment Summary</p><p className="text-sm text-blue-700 dark:text-blue-300">Amount: <span className="font-semibold">₹{salary.netSalary.toLocaleString('en-IN')}</span></p></div></div>
                </div>

                <div className="flex gap-3">
                    <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-neutral-300 dark:border-neutral-700 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800">Cancel</button>
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleConfirm} disabled={mutation.isPending} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 disabled:opacity-50">
                        {mutation.isPending ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><CheckCircle className="w-4 h-4" /> Mark Paid</>}
                    </motion.button>
                </div>
            </motion.div>
        </motion.div>
    );
}

// Helper for icon
const ChatIconInfo = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg>
);

function ViewDetailsModal({ salary, onClose }: { salary: SalaryRecord; onClose: () => void }) {
    const statusConfig = STATUS_CONFIG[salary.paymentStatus];

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} onClick={e => e.stopPropagation()} className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-lg w-full shadow-xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-neutral-900 dark:text-white">Salary Details</h2>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"><X className="w-5 h-5" /></button>
                </div>

                <div className="flex items-center gap-4 mb-6 p-4 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-bold">{salary.userId.personalDetails.firstName[0]}{salary.userId.personalDetails.lastName[0]}</div>
                    <div><p className="font-semibold text-neutral-900 dark:text-white">{salary.userId.personalDetails.firstName} {salary.userId.personalDetails.lastName}</p><p className="text-sm text-neutral-500">{salary.userId.employeeId} • {salary.userId.jobDetails.department}</p></div>
                    <span className={cn('ml-auto px-2.5 py-0.5 rounded-full text-xs font-medium', statusConfig.bgColor, statusConfig.color)}>{statusConfig.label}</span>
                </div>

                <div className="space-y-4">
                    <div className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                        <h3 className="font-semibold mb-3">Earnings</h3>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between"><span>Basic Salary</span><span>₹{salary.components.basicSalary.toLocaleString('en-IN')}</span></div>
                            <div className="flex justify-between"><span>HRA</span><span>₹{salary.components.houseRentAllowance.toLocaleString('en-IN')}</span></div>
                            <div className="flex justify-between"><span>Medical</span><span>₹{salary.components.medicalAllowance.toLocaleString('en-IN')}</span></div>
                            <div className="flex justify-between"><span>Transport</span><span>₹{salary.components.transportAllowance.toLocaleString('en-IN')}</span></div>
                            <div className="flex justify-between"><span>Other</span><span>₹{salary.components.otherAllowances.toLocaleString('en-IN')}</span></div>
                            <div className="border-t pt-2 font-semibold flex justify-between"><span>Gross</span><span>₹{salary.grossSalary.toLocaleString('en-IN')}</span></div>
                        </div>
                    </div>

                    <div className="p-4 bg-red-50 dark:bg-red-500/10 rounded-xl">
                        <h3 className="font-semibold mb-3 text-red-700 dark:text-red-400">Deductions</h3>
                        <div className="space-y-2 text-sm text-red-600 dark:text-red-400">
                            <div className="flex justify-between"><span>Provident Fund</span><span>₹{salary.deductions.providentFund.toLocaleString('en-IN')}</span></div>
                            <div className="flex justify-between"><span>Prof. Tax</span><span>₹{salary.deductions.professionalTax.toLocaleString('en-IN')}</span></div>
                            <div className="flex justify-between"><span>Income Tax</span><span>₹{salary.deductions.incomeTax.toLocaleString('en-IN')}</span></div>
                            <div className="border-t pt-2 font-semibold flex justify-between"><span>Total</span><span>₹{(salary.grossSalary - salary.netSalary).toLocaleString('en-IN')}</span></div>
                        </div>
                    </div>

                    <div className="p-4 bg-green-50 dark:bg-green-500/10 rounded-xl">
                        <div className="flex justify-between items-center"><span className="font-semibold text-green-700 dark:text-green-400">Net Salary</span><span className="text-2xl font-bold text-green-600">₹{salary.netSalary.toLocaleString('en-IN')}</span></div>
                    </div>

                    {salary.paymentDate && (
                        <div className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-xl">
                            <h3 className="font-semibold mb-2">Payment Info</h3>
                            <div className="text-sm space-y-1"><p>Method: {salary.paymentMethod}</p><p>Date: {format(new Date(salary.paymentDate), 'MMM dd, yyyy')}</p>{salary.transactionId && <p>Txn ID: {salary.transactionId}</p>}</div>
                        </div>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function PayrollManagement() {
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [departmentFilter, setDepartmentFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');

    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10; // Ideally redundant as backend handles it

    const [showSalaryModal, setShowSalaryModal] = useState(false);
    const [editingRecord, setEditingRecord] = useState<SalaryRecord | null>(null);
    const [viewingRecord, setViewingRecord] = useState<SalaryRecord | null>(null);
    const [markingPaid, setMarkingPaid] = useState<SalaryRecord | null>(null);
    const [showActions, setShowActions] = useState<string | null>(null);

    const queryClient = useQueryClient();

    // Fetch Salries
    const { data: salaryData, isLoading } = useQuery({
        queryKey: ['salaries', { month: selectedMonth, year: selectedYear, department: departmentFilter, status: statusFilter, page: currentPage }],
        queryFn: () => salaryService.getAllSalaries({
            month: selectedMonth,
            year: selectedYear,
            department: departmentFilter !== 'all' ? departmentFilter : undefined,
            status: statusFilter !== 'all' ? statusFilter : undefined,
            page: currentPage,
            limit: itemsPerPage
        }),
    });

    const salaries = (salaryData as any)?.salaries || [];
    const stats = {
        totalPayroll: (salaryData as any)?.totalPayrollAmount || 0,
        paidAmount: salaries.filter((s: any) => s.paymentStatus === 'paid').reduce((sum: number, s: any) => sum + s.netSalary, 0),
        paidCount: salaries.filter((s: any) => s.paymentStatus === 'paid').length,
        pendingAmount: salaries.filter((s: any) => s.paymentStatus !== 'paid').reduce((sum: number, s: any) => sum + s.netSalary, 0),
        pendingCount: salaries.filter((s: any) => s.paymentStatus !== 'paid').length,
    };
    const avgSalary = salaries.length ? Math.round(stats.totalPayroll / salaries.length) : 0;

    const totalPages = (salaryData as any)?.pagination?.pages || 1;

    // Fetch Employees (for Dropdown)
    const { data: employeesData } = useQuery({
        queryKey: ['employees-list'],
        queryFn: () => employeeService.getAllEmployees({ limit: 100 })
    });
    const employees = (employeesData as any)?.users || [];

    const deleteMutation = useMutation({
        mutationFn: (id: string) => salaryService.deleteSalary(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['salaries'] });
            toast.success('Salary deleted');
            setShowActions(null);
        },
        onError: (error: any) => toast.error('Failed to delete salary')
    });

    const handleDelete = (id: string) => {
        if (confirm('Are you sure you want to delete this record?')) {
            deleteMutation.mutate(id);
        }
    };

    const handleExport = () => {
        salaryService.exportSalaries({ month: selectedMonth, year: selectedYear });
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div><h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">Payroll Management</h1><p className="text-neutral-500 dark:text-neutral-400 mt-1">Manage employee salaries and payments</p></div>
                <div className="flex items-center gap-3">
                    <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"><Download className="w-4 h-4" />Export</button>
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => { setEditingRecord(null); setShowSalaryModal(true); }} className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 shadow-lg shadow-primary-500/25"><Plus className="w-5 h-5" />Create Salary</motion.button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <SummaryCard title="Total Payroll" value={`₹${(stats.totalPayroll / 100000).toFixed(1)}L`} icon={IndianRupee} gradient="bg-gradient-to-br from-blue-500 to-indigo-600" />
                <SummaryCard title="Paid Salaries" value={`₹${(stats.paidAmount / 100000).toFixed(1)}L`} subtitle={`${stats.paidCount} employees`} icon={CheckCircle} gradient="bg-gradient-to-br from-green-500 to-emerald-600" />
                <SummaryCard title="Pending Payments" value={`₹${(stats.pendingAmount / 100000).toFixed(1)}L`} subtitle={`${stats.pendingCount} employees`} icon={Clock} gradient="bg-gradient-to-br from-amber-500 to-orange-600" />
                <SummaryCard title="Average Salary" value={`₹${avgSalary.toLocaleString('en-IN')}`} subtitle="Per employee" icon={TrendingUp} gradient="bg-gradient-to-br from-purple-500 to-pink-600" />
            </div>

            <div className="flex flex-wrap gap-4 p-4 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800">
                <div><label className="block text-xs font-medium text-neutral-500 mb-1">Month</label><select value={selectedMonth} onChange={e => { setSelectedMonth(+e.target.value); setCurrentPage(1); }} className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm">{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
                <div><label className="block text-xs font-medium text-neutral-500 mb-1">Year</label><select value={selectedYear} onChange={e => { setSelectedYear(+e.target.value); setCurrentPage(1); }} className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm">{[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}</select></div>
                <div><label className="block text-xs font-medium text-neutral-500 mb-1">Department</label><select value={departmentFilter} onChange={e => { setDepartmentFilter(e.target.value); setCurrentPage(1); }} className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm"><option value="all">All Departments</option>{DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                <div><label className="block text-xs font-medium text-neutral-500 mb-1">Status</label><select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }} className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm"><option value="all">All Status</option><option value="pending">Pending</option><option value="paid">Paid</option></select></div>
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-neutral-50 dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700">
                            <tr>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Employee</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Department</th>
                                <th className="px-4 py-3 text-right text-sm font-semibold text-neutral-900 dark:text-white">Gross</th>
                                <th className="px-4 py-3 text-right text-sm font-semibold text-neutral-900 dark:text-white">Deductions</th>
                                <th className="px-4 py-3 text-right text-sm font-semibold text-neutral-900 dark:text-white">Net Salary</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-neutral-900 dark:text-white">Status</th>
                                <th className="px-4 py-3 text-right text-sm font-semibold text-neutral-900 dark:text-white">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <TableRowSkeleton key={i} columns={7} />
                                ))
                            ) : salaries.length === 0 ? (
                                <tr><td colSpan={7} className="px-4 py-16 text-center"><IndianRupee className="w-12 h-12 text-neutral-300 dark:text-neutral-600 mx-auto mb-4" /><p className="text-lg font-semibold text-neutral-900 dark:text-white">No salary records</p><p className="text-neutral-500 mt-1">Create salary records for this period</p></td></tr>
                            ) : salaries.map((s: SalaryRecord) => {
                                const config = STATUS_CONFIG[s.paymentStatus];
                                const totalDed = s.grossSalary - s.netSalary; // approximated
                                return (
                                    <tr key={s._id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                                        <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-xs font-semibold">{s.userId.personalDetails.firstName[0]}{s.userId.personalDetails.lastName[0]}</div><div><p className="font-medium text-neutral-900 dark:text-white text-sm">{s.userId.personalDetails.firstName} {s.userId.personalDetails.lastName}</p><p className="text-xs text-neutral-500">{s.userId.employeeId}</p></div></div></td>
                                        <td className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">{s.userId.jobDetails.department}</td>
                                        <td className="px-4 py-3 text-sm text-right font-mono text-neutral-600 dark:text-neutral-400">₹{s.grossSalary.toLocaleString('en-IN')}</td>
                                        <td className="px-4 py-3 text-sm text-right font-mono text-red-600">-₹{totalDed.toLocaleString('en-IN')}</td>
                                        <td className="px-4 py-3 text-sm text-right font-mono font-bold text-green-600">₹{s.netSalary.toLocaleString('en-IN')}</td>
                                        <td className="px-4 py-3"><span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium', config.bgColor, config.color)}>{config.label}</span></td>
                                        <td className="px-4 py-3 text-right relative">
                                            <button onClick={() => setShowActions(showActions === s._id ? null : s._id)} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700"><MoreVertical className="w-4 h-4 text-neutral-500" /></button>
                                            {showActions === s._id && (
                                                <div className="absolute right-4 top-full mt-1 w-40 bg-white dark:bg-neutral-800 rounded-xl shadow-lg border border-neutral-200 dark:border-neutral-700 py-1 z-10">
                                                    <button onClick={() => { setViewingRecord(s); setShowActions(null); }} className="w-full px-4 py-2 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-700 flex items-center gap-2"><Eye className="w-4 h-4" />View</button>
                                                    <button onClick={() => { setEditingRecord(s); setShowSalaryModal(true); setShowActions(null); }} className="w-full px-4 py-2 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-700 flex items-center gap-2"><Edit className="w-4 h-4" />Edit</button>
                                                    {s.paymentStatus !== 'paid' && <button onClick={() => { setMarkingPaid(s); setShowActions(null); }} className="w-full px-4 py-2 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-700 flex items-center gap-2 text-green-600"><CheckCircle className="w-4 h-4" />Mark Paid</button>}
                                                    <button onClick={() => handleDelete(s._id)} className="w-full px-4 py-2 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-700 flex items-center gap-2 text-red-600"><Trash2 className="w-4 h-4" />Delete</button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {salaries.length > 0 && (
                    <div className="flex items-center justify-between p-4 border-t border-neutral-200 dark:border-neutral-800">
                        <p className="text-sm text-neutral-500">Showing {Math.min((currentPage - 1) * itemsPerPage + 1, salaries.length)} to {Math.min(currentPage * itemsPerPage, (salaryData as any)?.pagination?.total || salaries.length)} of {(salaryData as any)?.pagination?.total || salaries.length}</p>
                        <div className="flex gap-2">
                            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"><ChevronLeft className="w-4 h-4" /></button>
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(page => <button key={page} onClick={() => setCurrentPage(page)} className={cn('w-8 h-8 rounded-lg text-sm font-medium', page === currentPage ? 'bg-primary-600 text-white' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400')}>{page}</button>)}
                            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"><ChevronRight className="w-4 h-4" /></button>
                        </div>
                    </div>
                )}
            </div>

            <AnimatePresence>
                {showSalaryModal && <SalaryModal isOpen={showSalaryModal} onClose={() => { setShowSalaryModal(false); setEditingRecord(null); }} employees={employees} editingRecord={editingRecord} />}
                {viewingRecord && <ViewDetailsModal salary={viewingRecord} onClose={() => setViewingRecord(null)} />}
                {markingPaid && <MarkPaidModal salary={markingPaid} onClose={() => setMarkingPaid(null)} />}
            </AnimatePresence>
        </div>
    );
}
