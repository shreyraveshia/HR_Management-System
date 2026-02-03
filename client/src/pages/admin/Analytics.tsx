/**
 * Analytics Dashboard Page
 * 
 * Visualizes HR metrics using charts and stats cards
 */

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend
} from 'recharts';
import {
    Users,
    UserCheck,
    UserX,
    Clock,
    TrendingUp,
    Briefcase,
    Calendar,
    IndianRupee,
    PieChart as PieIcon
} from 'lucide-react';
import analyticsService from '@/services/analyticsService';
import { LoadingSpinner, ErrorState } from '@/components/common';
import { cn } from '@/utils/cn';

// =====================================
// CHART COLORS
// =====================================

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

// =====================================
// SUB COMPONENTS
// =====================================

function StatCard({ title, value, icon: Icon, color, subValue }: {
    title: string; value: string | number; icon: React.ElementType; color: string; subValue?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-neutral-900 rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800 shadow-sm hover:shadow-md transition-shadow"
        >
            <div className="flex items-start justify-between mb-4">
                <div className={cn("p-3 rounded-xl", color)}>
                    <Icon className="w-6 h-6 text-white" />
                </div>
                {subValue && (
                    <span className="text-xs font-medium px-2 py-1 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 rounded-lg">
                        {subValue}
                    </span>
                )}
            </div>
            <div>
                <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">{title}</p>
                <h3 className="text-2xl font-bold text-neutral-900 dark:text-white mt-1">{value}</h3>
            </div>
        </motion.div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function Analytics() {
    // Queries
    const { data: dashboardStats, isLoading: statsLoading } = useQuery({
        queryKey: ['analytics', 'dashboard'],
        queryFn: analyticsService.getDashboardStats
    });

    const { data: attendanceTrends, isLoading: trendsLoading } = useQuery({
        queryKey: ['analytics', 'attendance'],
        queryFn: analyticsService.getAttendanceTrends
    });

    const { data: salaryDist, isLoading: salaryLoading } = useQuery({
        queryKey: ['analytics', 'salary'],
        queryFn: analyticsService.getSalaryDistribution
    });

    const { data: leaveStats, isLoading: leaveLoading } = useQuery({
        queryKey: ['analytics', 'leaves'],
        queryFn: analyticsService.getLeaveStats
    });

    const isLoading = statsLoading || trendsLoading || salaryLoading || leaveLoading;
    const stats = (dashboardStats as any)?.data;
    const trends = (attendanceTrends as any)?.data || [];
    const salaryData = (salaryDist as any)?.data || [];
    const leaveData = (leaveStats as any)?.data || [];

    if (isLoading) return <LoadingSpinner />;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">HR Analytics</h1>
                <p className="text-neutral-500 dark:text-neutral-400 mt-1">
                    Insights and performance metrics
                </p>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    title="Total Employees"
                    value={stats?.totalEmployees || 0}
                    icon={Users}
                    color="bg-blue-500"
                    subValue="Active"
                />
                <StatCard
                    title="Present Today"
                    value={stats?.attendanceToday || 0}
                    icon={UserCheck}
                    color="bg-green-500"
                    subValue={`${Math.round(((stats?.attendanceToday || 0) / (stats?.totalEmployees || 1)) * 100)}%`}
                />
                <StatCard
                    title="On Leave"
                    value={stats?.leavesToday || 0}
                    icon={Calendar}
                    color="bg-amber-500"
                />
                <StatCard
                    title="Pending Requests"
                    value={stats?.pendingLeaves || 0}
                    icon={Clock}
                    color="bg-purple-500"
                    subValue="Needs Action"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Attendance Trends Chart */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-white dark:bg-neutral-900 rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800"
                >
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Attendance Trends</h3>
                            <p className="text-sm text-neutral-500">Average attendance over last 6 months</p>
                        </div>
                        <div className="p-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                            <TrendingUp className="w-5 h-5 text-neutral-500" />
                        </div>
                    </div>

                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={trends}>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                                <XAxis
                                    dataKey="name"
                                    stroke="#888888"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <YAxis
                                    stroke="#888888"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(value) => `${value}%`}
                                />
                                <Tooltip
                                    cursor={{ fill: 'transparent' }}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar
                                    dataKey="percentage"
                                    fill="#4f46e5"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </motion.div>

                {/* Salary Distribution Pie Chart */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-white dark:bg-neutral-900 rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800"
                >
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Salary By Department</h3>
                            <p className="text-sm text-neutral-500">Total payroll cost distribution</p>
                        </div>
                        <div className="p-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                            <IndianRupee className="w-5 h-5 text-neutral-500" />
                        </div>
                    </div>

                    <div className="h-[300px] w-full flex items-center justify-center">
                        {salaryData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={salaryData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {salaryData.map((entry: any, index: number) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="text-center text-neutral-500">
                                <p>No salary data available</p>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Leave Stats */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white dark:bg-neutral-900 rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800"
                >
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h3 className="text-lg font-bold text-neutral-900 dark:text-white">Leave Utilization</h3>
                            <p className="text-sm text-neutral-500">Approved leaves by type (YTD)</p>
                        </div>
                        <div className="p-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                            <PieIcon className="w-5 h-5 text-neutral-500" />
                        </div>
                    </div>

                    <div className="h-[300px] w-full flex items-center justify-center">
                        {leaveData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart layout="vertical" data={leaveData} margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.1} />
                                    <XAxis type="number" hide />
                                    <YAxis
                                        dataKey="name"
                                        type="category"
                                        axisLine={false}
                                        tickLine={false}
                                        width={80}
                                        tick={{ fill: '#888888', fontSize: 12 }}
                                    />
                                    <Tooltip
                                        cursor={{ fill: 'transparent' }}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Bar dataKey="value" fill="#ec4899" radius={[0, 4, 4, 0]} barSize={20}>
                                        {leaveData.map((entry: any, index: number) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="text-center text-neutral-500">
                                <p>No leave data available</p>
                            </div>
                        )}
                    </div>
                </motion.div>

                {/* Coming Soon Section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-gradient-to-br from-primary-600 to-indigo-700 rounded-2xl p-8 text-white flex flex-col justify-center items-center text-center relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-10 opacity-10">
                        <Briefcase className="w-40 h-40" />
                    </div>
                    <div className="relative z-10">
                        <h3 className="text-2xl font-bold mb-2">More Insights Coming Soon</h3>
                        <p className="text-blue-100 mb-6 max-w-sm mx-auto">
                            We are working on AI-driven predictions for attrition, performance analysis, and automated reports.
                        </p>
                        <button className="px-6 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl font-medium transition-colors border border-white/10">
                            View Roadmap
                        </button>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
