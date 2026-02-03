/**
 * My Payroll Page
 * Employee view for salary history and payslips
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    Download,
    IndianRupee,
    TrendingUp,
    CreditCard,
    FileText,
    AlertCircle
} from 'lucide-react';

import { useAuthStore } from '@/store/authStore';
import salaryService from '@/services/salaryService';
import { TableRowSkeleton, ErrorState } from '@/components/common';
import { cn } from '@/utils/cn';

// =====================================
// HELPER COMPONENTS
// =====================================

function StatCard({ title, value, icon: Icon, color, delay }: {
    title: string; value: string; icon: React.ElementType; color: string; delay: number;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, duration: 0.4 }}
            className="bg-white dark:bg-neutral-900 rounded-2xl p-5 border border-neutral-200 dark:border-neutral-800 shadow-sm"
        >
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">{title}</p>
                    <p className="text-2xl font-bold text-neutral-900 dark:text-white mt-1">{value}</p>
                </div>
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", color)}>
                    <Icon className="w-5 h-5 text-white" />
                </div>
            </div>
        </motion.div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function MyPayroll() {
    const user = useAuthStore(state => state.user);
    const [year, setYear] = useState(new Date().getFullYear());

    const { data, isLoading, error } = useQuery({
        queryKey: ['my-yearly-salary', user?._id, year],
        queryFn: () => {
            if (!user?._id) throw new Error('User not found');
            return salaryService.getUserYearlySalary(user._id, year);
        },
        enabled: !!user?._id
    });

    const yearlyData = data?.yearlySalary || [];
    const stats = data?.totalCTC || { gross: '₹0', net: '₹0', deductions: '₹0' };

    const handleDownload = async (salaryId: string, month: string) => {
        try {
            await salaryService.downloadSalarySlipPDF(salaryId, `Payslip_${month}_${year}`);
        } catch (error) {
            console.error('Download failed', error);
        }
    };

    if (error) {
        return <ErrorState message="Failed to load payroll data. Please try again later." />;
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">My Payroll</h1>
                    <p className="text-neutral-500 dark:text-neutral-400 mt-1">View your salary history and download payslips</p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Year:</span>
                    <select
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                    >
                        {[2023, 2024, 2025, 2026].map(y => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard
                    title="Total Gross Earnings"
                    value={stats.gross}
                    icon={IndianRupee}
                    color="bg-primary-500"
                    delay={0.1}
                />
                <StatCard
                    title="Total Deductions"
                    value={stats.deductions}
                    icon={TrendingUp}
                    color="bg-red-500"
                    delay={0.2}
                />
                <StatCard
                    title="Net Take Home"
                    value={stats.net}
                    icon={CreditCard}
                    color="bg-green-600"
                    delay={0.3}
                />
            </div>

            {/* Salary History List */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden shadow-sm"
            >
                <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/50">
                    <h2 className="font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                        <FileText className="w-5 h-5 text-neutral-500" />
                        Salary Slips ({yearlyData.length})
                    </h2>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-neutral-50 dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">Month</th>
                                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-right text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">Gross</th>
                                <th className="px-6 py-3 text-right text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">Deductions</th>
                                <th className="px-6 py-3 text-right text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">Net Salary</th>
                                <th className="px-6 py-3 text-right text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                            {isLoading ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <TableRowSkeleton key={i} columns={6} />
                                ))
                            ) : yearlyData.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-neutral-500 dark:text-neutral-400">
                                        <div className="flex flex-col items-center justify-center">
                                            <AlertCircle className="w-12 h-12 mb-3 text-neutral-300 dark:text-neutral-600" />
                                            <p className="text-lg font-medium">No salary records found for {year}</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                yearlyData.map((salary: any) => { // Type definition for yearly salary item needed
                                    // salary object here actually comes from `getUserYearlySalary` which we defined in service
                                    // But Wait, where is `_id`? 
                                    // The `yearlySalary` array in `salary.controller.ts` includes `month`, `monthNum`, `grossSalary`, `netSalary`, `deductions`, `status`. 
                                    // IT DOES NOT INCLUDE `_id`!
                                    // I checked `salary.controller.ts` Line 1000. It creates a mapped object.
                                    // I need `_id` to download the slip!
                                    // I MUST FIX THE CONTROLLER `getUserYearlySalary` to include `_id`!

                                    const statusColors: Record<string, string> = {
                                        paid: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400',
                                        pending: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400',
                                        processed: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
                                    };

                                    return (
                                        <tr key={salary.monthNum} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-neutral-900 dark:text-white">
                                                {salary.month}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-medium capitalize", statusColors[salary.status] || statusColors.pending)}>
                                                    {salary.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-mono text-neutral-600 dark:text-neutral-400">
                                                {salary.grossSalary.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-mono text-red-600 dark:text-red-400">
                                                -{salary.deductions.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-mono font-bold text-green-600 dark:text-green-500">
                                                {salary.netSalary.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                                {salary.status === 'paid' && (
                                                    <button
                                                        onClick={() => handleDownload(salary.id, salary.month)} // salary.id needs to be added to controller
                                                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-primary-600 font-medium transition-colors"
                                                    >
                                                        <Download className="w-4 h-4" />
                                                        Slip
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        </div>
    );
}
