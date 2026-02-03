/**
 * Admin Dashboard
 * 
 * Comprehensive dashboard with real-time stats, charts, and activity feed
 */

import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Users,
    CheckCircle,
    Briefcase,
    Clock,
    DollarSign,
    AlertCircle,
    TrendingUp,
    TrendingDown,
    Plus,
    FileText,
    BarChart3,
    Calendar,
    ChevronRight,
    RefreshCw,
    Download,
    UserPlus,
    ClipboardCheck,
} from 'lucide-react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend,
    BarChart,
    Bar,
} from 'recharts';
import { format, subDays } from 'date-fns';

import { useAuthStore } from '@/store/authStore';
import { cn } from '@/utils/cn';

// =====================================
// TYPES
// =====================================

interface StatCard {
    id: string;
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ElementType;
    gradient: string;
    trend?: { value: number; positive: boolean; text: string };
    link?: string;
    live?: boolean;
}

interface Activity {
    id: string;
    type: 'employee' | 'leave' | 'attendance' | 'payroll';
    message: string;
    timestamp: string;
    user: { name: string; initials: string; avatar?: string };
}

// =====================================
// MOCK DATA
// =====================================

const generateAttendanceTrends = () => {
    return Array.from({ length: 30 }, (_, i) => ({
        date: format(subDays(new Date(), 29 - i), 'MMM dd'),
        rate: Math.floor(Math.random() * 15) + 80,
    }));
};

const departmentData = [
    { name: 'Engineering', value: 45 },
    { name: 'Sales', value: 28 },
    { name: 'Marketing', value: 20 },
    { name: 'HR', value: 15 },
    { name: 'Finance', value: 18 },
    { name: 'Operations', value: 19 },
];

const leaveData = [
    { type: 'Paid', approved: 25, pending: 5, rejected: 3 },
    { type: 'Sick', approved: 18, pending: 3, rejected: 2 },
    { type: 'Casual', approved: 22, pending: 4, rejected: 1 },
    { type: 'Unpaid', approved: 5, pending: 1, rejected: 0 },
];

const recentActivities: Activity[] = [
    {
        id: '1',
        type: 'employee',
        message: 'New employee John Doe joined Engineering team',
        timestamp: '5 minutes ago',
        user: { name: 'HR Admin', initials: 'HA' },
    },
    {
        id: '2',
        type: 'leave',
        message: 'Sarah Wilson\'s leave request was approved',
        timestamp: '15 minutes ago',
        user: { name: 'Manager', initials: 'MG' },
    },
    {
        id: '3',
        type: 'attendance',
        message: 'Late arrival flagged for Mike Johnson',
        timestamp: '1 hour ago',
        user: { name: 'System', initials: 'SY' },
    },
    {
        id: '4',
        type: 'leave',
        message: 'New sick leave request from Emily Chen',
        timestamp: '2 hours ago',
        user: { name: 'Emily Chen', initials: 'EC' },
    },
    {
        id: '5',
        type: 'payroll',
        message: 'January payroll processing completed',
        timestamp: '3 hours ago',
        user: { name: 'Finance', initials: 'FN' },
    },
    {
        id: '6',
        type: 'employee',
        message: 'Profile updated for David Brown',
        timestamp: '4 hours ago',
        user: { name: 'David Brown', initials: 'DB' },
    },
];

const upcomingLeaves = [
    { date: '2024-02-10', count: 3, employees: ['John D.', 'Sarah W.', 'Mike J.'] },
    { date: '2024-02-12', count: 2, employees: ['Emily C.', 'David B.'] },
    { date: '2024-02-15', count: 5, employees: ['Alice K.', 'Bob M.', '+3 more'] },
];

// =====================================
// CONSTANTS
// =====================================

const CHART_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'];

const ACTIVITY_ICONS: Record<string, { icon: React.ElementType; bg: string; color: string }> = {
    employee: { icon: UserPlus, bg: 'bg-blue-100 dark:bg-blue-500/20', color: 'text-blue-600 dark:text-blue-400' },
    leave: { icon: Briefcase, bg: 'bg-purple-100 dark:bg-purple-500/20', color: 'text-purple-600 dark:text-purple-400' },
    attendance: { icon: ClipboardCheck, bg: 'bg-green-100 dark:bg-green-500/20', color: 'text-green-600 dark:text-green-400' },
    payroll: { icon: DollarSign, bg: 'bg-amber-100 dark:bg-amber-500/20', color: 'text-amber-600 dark:text-amber-400' },
};

// =====================================
// SUB COMPONENTS
// =====================================

function StatCardComponent({ card, index }: { card: StatCard; index: number }) {
    const Icon = card.icon;

    const CardContent = (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ y: -4 }}
            className={cn(
                'relative overflow-hidden rounded-2xl p-6 cursor-pointer transition-shadow hover:shadow-xl',
                card.gradient
            )}
        >
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10">
                <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <circle cx="80" cy="20" r="50" fill="white" />
                    <circle cx="0" cy="100" r="40" fill="white" />
                </svg>
            </div>

            {/* Live Indicator */}
            {card.live && (
                <div className="absolute top-4 right-4 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    <span className="text-xs text-white/80 font-medium">Live</span>
                </div>
            )}

            <div className="relative z-10">
                <div className="inline-flex p-3 rounded-xl bg-white/20 mb-4">
                    <Icon className="w-6 h-6 text-white" />
                </div>
                <p className="text-3xl font-bold text-white">{card.value}</p>
                <p className="text-sm text-white/80 mt-1">{card.subtitle || card.title}</p>

                {card.trend && (
                    <div className="flex items-center gap-1 mt-3">
                        {card.trend.positive ? (
                            <TrendingUp className="w-4 h-4 text-green-300" />
                        ) : (
                            <TrendingDown className="w-4 h-4 text-red-300" />
                        )}
                        <span className={cn(
                            'text-sm font-medium',
                            card.trend.positive ? 'text-green-300' : 'text-red-300'
                        )}>
                            {card.trend.text}
                        </span>
                    </div>
                )}
            </div>
        </motion.div>
    );

    if (card.link) {
        return <Link to={card.link}>{CardContent}</Link>;
    }

    return CardContent;
}

function ActivityItem({ activity }: { activity: Activity }) {
    const config = ACTIVITY_ICONS[activity.type];
    const Icon = config.icon;

    return (
        <div className="flex items-start gap-3 p-3 rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
            <div className={cn('w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0', config.bg)}>
                <Icon className={cn('w-5 h-5', config.color)} />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm text-neutral-900 dark:text-white">{activity.message}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{activity.timestamp}</p>
            </div>
        </div>
    );
}

function QuickActionButton({
    icon: Icon,
    label,
    to
}: {
    icon: React.ElementType;
    label: string;
    to: string;
}) {
    return (
        <Link to={to}>
            <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-3 p-4 bg-neutral-50 dark:bg-neutral-800 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
            >
                <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                </div>
                <span className="font-medium text-neutral-900 dark:text-white">{label}</span>
                <ChevronRight className="w-4 h-4 text-neutral-400 ml-auto" />
            </motion.div>
        </Link>
    );
}

function CustomTooltip({ active, payload, label }: any) {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white dark:bg-neutral-800 p-3 rounded-lg shadow-lg border border-neutral-200 dark:border-neutral-700">
                <p className="text-sm font-medium text-neutral-900 dark:text-white">{label}</p>
                {payload.map((item: any, index: number) => (
                    <p key={index} className="text-sm text-neutral-600 dark:text-neutral-300">
                        {item.name}: <span className="font-medium">{item.value}</span>
                    </p>
                ))}
            </div>
        );
    }
    return null;
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function AdminDashboard() {
    const { user } = useAuthStore();
    const [isRefreshing, setIsRefreshing] = useState(false);

    const attendanceTrends = useMemo(() => generateAttendanceTrends(), []);
    const firstName = user?.personalDetails?.firstName || 'Admin';

    const stats: StatCard[] = [
        {
            id: 'total-employees',
            title: 'Total Employees',
            value: '145',
            icon: Users,
            gradient: 'bg-gradient-to-br from-blue-500 to-blue-600',
            trend: { value: 12, positive: true, text: '+12 this month' },
            link: '/admin/employees',
        },
        {
            id: 'present-today',
            title: 'Present Today',
            value: '132',
            subtitle: '91% attendance',
            icon: CheckCircle,
            gradient: 'bg-gradient-to-br from-emerald-500 to-teal-600',
            live: true,
            link: '/admin/attendance',
        },
        {
            id: 'on-leave',
            title: 'On Leave Today',
            value: '8',
            icon: Briefcase,
            gradient: 'bg-gradient-to-br from-purple-500 to-pink-600',
            link: '/admin/leaves',
        },
        {
            id: 'pending-approvals',
            title: 'Pending Approvals',
            value: '5',
            subtitle: 'Leave requests',
            icon: Clock,
            gradient: 'bg-gradient-to-br from-amber-500 to-orange-600',
            link: '/admin/leaves',
        },
        {
            id: 'payroll',
            title: 'Total Payroll',
            value: '₹45,00,000',
            subtitle: 'This month',
            icon: DollarSign,
            gradient: 'bg-gradient-to-br from-indigo-500 to-violet-600',
            link: '/admin/payroll',
        },
        {
            id: 'late-arrivals',
            title: 'Late Arrivals',
            value: '15',
            subtitle: '10% of present',
            icon: AlertCircle,
            gradient: 'bg-gradient-to-br from-red-500 to-rose-600',
            trend: { value: 3, positive: false, text: '+3 from yesterday' },
        },
    ];

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await new Promise(resolve => setTimeout(resolve, 1500));
        setIsRefreshing(false);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">
                        Welcome back, {firstName}! 👋
                    </h1>
                    <p className="text-neutral-500 dark:text-neutral-400 mt-1">
                        Here's what's happening in your organization today
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="flex items-center gap-2 px-4 py-2 bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 rounded-xl font-medium hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors disabled:opacity-50"
                    >
                        <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin')} />
                        <span className="hidden sm:inline">Refresh</span>
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors">
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Export Report</span>
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {stats.map((stat, index) => (
                    <StatCardComponent key={stat.id} card={stat} index={index} />
                ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Attendance Trends */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="lg:col-span-2 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6"
                >
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                            Attendance Trends - Last 30 Days
                        </h2>
                        <Link
                            to="/admin/analytics"
                            className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            View Details
                        </Link>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={attendanceTrends}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis
                                dataKey="date"
                                tick={{ fontSize: 12, fill: '#9ca3af' }}
                                tickLine={false}
                                axisLine={{ stroke: '#e5e7eb' }}
                            />
                            <YAxis
                                tick={{ fontSize: 12, fill: '#9ca3af' }}
                                tickLine={false}
                                axisLine={{ stroke: '#e5e7eb' }}
                                domain={[60, 100]}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <defs>
                                <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <Line
                                type="monotone"
                                dataKey="rate"
                                name="Attendance %"
                                stroke="#6366f1"
                                strokeWidth={3}
                                dot={false}
                                activeDot={{ r: 6, fill: '#6366f1' }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </motion.div>

                {/* Department Distribution */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6"
                >
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-6">
                        Department Distribution
                    </h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={departmentData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={100}
                                paddingAngle={2}
                                dataKey="value"
                            >
                                {departmentData.map((_, index) => (
                                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                                formatter={(value) => <span className="text-sm text-neutral-600 dark:text-neutral-300">{value}</span>}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </motion.div>

                {/* Leave Statistics */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6"
                >
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-6">
                        Leave Statistics This Month
                    </h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={leaveData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis
                                dataKey="type"
                                tick={{ fontSize: 12, fill: '#9ca3af' }}
                                tickLine={false}
                                axisLine={{ stroke: '#e5e7eb' }}
                            />
                            <YAxis
                                tick={{ fontSize: 12, fill: '#9ca3af' }}
                                tickLine={false}
                                axisLine={{ stroke: '#e5e7eb' }}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                                formatter={(value) => <span className="text-sm text-neutral-600 dark:text-neutral-300 capitalize">{value}</span>}
                            />
                            <Bar dataKey="approved" name="Approved" fill="#10b981" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="rejected" name="Rejected" fill="#ef4444" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </motion.div>
            </div>

            {/* Bottom Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Activity */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="lg:col-span-2 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6"
                >
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                            Recent Activity
                        </h2>
                        <Link
                            to="/admin/activity"
                            className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            View All
                        </Link>
                    </div>
                    <div className="space-y-1 max-h-96 overflow-y-auto">
                        {recentActivities.map((activity) => (
                            <ActivityItem key={activity.id} activity={activity} />
                        ))}
                    </div>
                </motion.div>

                {/* Quick Actions */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6"
                >
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">
                        Quick Actions
                    </h2>
                    <div className="space-y-3">
                        <QuickActionButton icon={Plus} label="Add New Employee" to="/admin/employees/new" />
                        <QuickActionButton icon={Clock} label="Pending Approvals" to="/admin/leaves?filter=pending" />
                        <QuickActionButton icon={FileText} label="Generate Report" to="/admin/payroll" />
                        <QuickActionButton icon={BarChart3} label="View Analytics" to="/admin/analytics" />
                    </div>

                    {/* Upcoming Leaves */}
                    <h3 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400 mt-6 mb-3">
                        Upcoming Leaves
                    </h3>
                    <div className="space-y-2">
                        {upcomingLeaves.map((item, index) => (
                            <div
                                key={index}
                                className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl"
                            >
                                <div className="flex items-center gap-3">
                                    <Calendar className="w-4 h-4 text-neutral-400" />
                                    <span className="text-sm text-neutral-900 dark:text-white">
                                        {format(new Date(item.date), 'MMM dd')}
                                    </span>
                                </div>
                                <span className="text-xs font-medium px-2 py-1 bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 rounded-full">
                                    {item.count} employees
                                </span>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
