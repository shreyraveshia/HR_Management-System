/**
 * Employee Dashboard
 * 
 * Main dashboard with stats, attendance tracking, and activity timeline
 */

import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Calendar,
    CheckCircle,
    Briefcase,
    Clock,
    LogIn,
    LogOut,
    Plus,
    FileText,
    User,
    ChevronRight,
    CalendarDays,
    Megaphone,
    X,
    DollarSign,
    AlertCircle
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import announcementService from '@/services/announcementService';
import toast from 'react-hot-toast';

import { useAuthStore } from '@/store/authStore';
import { attendanceService } from '@/services/attendanceService';
import { cn } from '@/utils/cn';

// =====================================
// TYPES
// =====================================

interface StatCard {
    id: string;
    title: string;
    value: string | number;
    subtitle: string;
    icon: React.ElementType;
    gradient: string;
    textColor: string;
}

interface Activity {
    id: string;
    type: 'leave' | 'attendance' | 'profile' | 'approval';
    title: string;
    description: string;
    time: string;
    icon: React.ElementType;
    iconBg: string;
    iconColor: string;
}

// =====================================
// HELPERS
// =====================================

function getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
}

function formatTime(date: Date): string {
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    });
}

function formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

function calculateWorkHours(checkInTime: Date): string {
    const now = new Date();
    const diff = now.getTime() - checkInTime.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
}

// =====================================
// ANIMATION VARIANTS
// =====================================

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.1 },
    },
};

const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: 'easeOut' },
    },
};

const fabVariants = {
    hidden: { scale: 0, opacity: 0 },
    visible: { scale: 1, opacity: 1 },
};

const menuItemVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0 },
};

// =====================================
// STAT CARD COMPONENT
// =====================================

function StatCard({ card, index }: { card: StatCard; index: number }) {
    const Icon = card.icon;

    return (
        <motion.div
            variants={cardVariants}
            custom={index}
            className={cn(
                'relative overflow-hidden rounded-2xl p-6',
                card.gradient
            )}
        >
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10">
                <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <circle cx="80" cy="20" r="40" fill="white" />
                    <circle cx="20" cy="80" r="30" fill="white" />
                </svg>
            </div>

            <div className="relative z-10">
                <div className={cn('inline-flex p-3 rounded-xl bg-white/20 mb-4', card.textColor)}>
                    <Icon className="w-6 h-6" />
                </div>
                <p className={cn('text-3xl font-bold mb-1', card.textColor)}>{card.value}</p>
                <p className={cn('text-sm opacity-80', card.textColor)}>{card.subtitle}</p>
            </div>
        </motion.div>
    );
}

// =====================================
// ACTIVITY ITEM COMPONENT
// =====================================

function ActivityItem({ activity }: { activity: Activity }) {
    const Icon = activity.icon;

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex gap-4"
        >
            <div className="flex flex-col items-center">
                <div className={cn('w-10 h-10 rounded-full flex items-center justify-center', activity.iconBg)}>
                    <Icon className={cn('w-5 h-5', activity.iconColor)} />
                </div>
                <div className="w-0.5 flex-1 bg-neutral-200 dark:bg-neutral-700 mt-2" />
            </div>
            <div className="flex-1 pb-6">
                <p className="font-medium text-neutral-900 dark:text-white">{activity.title}</p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">{activity.description}</p>
                <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">{activity.time}</p>
            </div>
        </motion.div>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function Dashboard() {
    const { user } = useAuthStore();
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isCheckedIn, setIsCheckedIn] = useState(false);
    const [checkInTime, setCheckInTime] = useState<Date | null>(null);
    const [workHours, setWorkHours] = useState('0h 0m');
    const [isLoading, setIsLoading] = useState(false);
    const [showFabMenu, setShowFabMenu] = useState(false);

    // Fetch announcements
    const { data: announcementData } = useQuery({
        queryKey: ['announcements'],
        queryFn: () => announcementService.getAllAnnouncements({ limit: 3 }),
    });
    const announcements = (announcementData as any)?.announcements || [];

    // Live clock
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date());
            if (checkInTime) {
                setWorkHours(calculateWorkHours(checkInTime));
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [checkInTime]);

    // Check today's attendance status
    useEffect(() => {
        const checkTodayStatus = async () => {
            try {
                const response = await attendanceService.getTodayStatus();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const data = response as any;
                if (data?.attendance?.checkIn) {
                    setIsCheckedIn(true);
                    setCheckInTime(new Date(data.attendance.checkIn));
                }
            } catch {
                // No attendance record for today
            }
        };
        checkTodayStatus();
    }, []);

    const greeting = useMemo(() => getGreeting(), []);
    const firstName = user?.personalDetails?.firstName || 'User';

    // Stats data
    const stats: StatCard[] = [
        {
            id: 'working-days',
            title: 'Working Days',
            value: '22',
            subtitle: 'Total this month',
            icon: Calendar,
            gradient: 'bg-gradient-to-br from-indigo-500 to-blue-600',
            textColor: 'text-white',
        },
        {
            id: 'present-days',
            title: 'Present Days',
            value: '18',
            subtitle: '82% attendance',
            icon: CheckCircle,
            gradient: 'bg-gradient-to-br from-emerald-500 to-teal-600',
            textColor: 'text-white',
        },
        {
            id: 'leave-balance',
            title: 'Leave Balance',
            value: '12',
            subtitle: 'Days remaining',
            icon: Briefcase,
            gradient: 'bg-gradient-to-br from-purple-500 to-pink-600',
            textColor: 'text-white',
        },
        {
            id: 'pending',
            title: 'Pending',
            value: '2',
            subtitle: 'Leave requests',
            icon: Clock,
            gradient: 'bg-gradient-to-br from-amber-500 to-orange-600',
            textColor: 'text-white',
        },
    ];

    // Recent activities
    const activities: Activity[] = [
        {
            id: '1',
            type: 'approval',
            title: 'Leave Request Approved',
            description: 'Your casual leave for Feb 10-12 has been approved',
            time: '2 hours ago',
            icon: CheckCircle,
            iconBg: 'bg-green-100 dark:bg-green-500/20',
            iconColor: 'text-green-600 dark:text-green-400',
        },
        {
            id: '2',
            type: 'attendance',
            title: 'Checked In',
            description: 'You checked in at 9:15 AM from Office',
            time: 'Today, 9:15 AM',
            icon: LogIn,
            iconBg: 'bg-blue-100 dark:bg-blue-500/20',
            iconColor: 'text-blue-600 dark:text-blue-400',
        },
        {
            id: '3',
            type: 'leave',
            title: 'Leave Request Submitted',
            description: 'Sick leave request for Feb 15 submitted',
            time: 'Yesterday',
            icon: FileText,
            iconBg: 'bg-purple-100 dark:bg-purple-500/20',
            iconColor: 'text-purple-600 dark:text-purple-400',
        },
        {
            id: '4',
            type: 'profile',
            title: 'Profile Updated',
            description: 'Phone number updated successfully',
            time: '3 days ago',
            icon: User,
            iconBg: 'bg-neutral-100 dark:bg-neutral-500/20',
            iconColor: 'text-neutral-600 dark:text-neutral-400',
        },
    ];

    // Upcoming leaves
    const upcomingLeaves = [
        { date: 'Feb 10-12', type: 'Casual', days: 3, status: 'approved' },
        { date: 'Feb 15', type: 'Sick', days: 1, status: 'pending' },
    ];

    const handleCheckIn = async () => {
        setIsLoading(true);
        try {
            await attendanceService.checkIn();
            setIsCheckedIn(true);
            setCheckInTime(new Date());
            toast.success('Checked in successfully!');
        } catch (error) {
            toast.error('Failed to check in');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCheckOut = async () => {
        setIsLoading(true);
        try {
            await attendanceService.checkOut();
            setIsCheckedIn(false);
            setCheckInTime(null);
            setWorkHours('0h 0m');
            toast.success('Checked out successfully!');
        } catch (error) {
            toast.error('Failed to check out');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Welcome Section */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white">
                        {greeting}, {firstName}! 👋
                    </h1>
                    <p className="text-neutral-500 dark:text-neutral-400 mt-1">
                        Here's what's happening with your work today
                    </p>
                </div>
                <div className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
                    <CalendarDays className="w-4 h-4" />
                    <span>{formatDate(currentTime)}</span>
                </div>
            </motion.div>

            {/* Stats Grid */}
            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
                {stats.map((card, index) => (
                    <StatCard key={card.id} card={card} index={index} />
                ))}
            </motion.div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Today's Attendance Card */}
                <motion.div
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                    className="lg:col-span-2 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm"
                >
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                            Today's Attendance
                        </h2>
                        {isCheckedIn && (
                            <span className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                Active
                            </span>
                        )}
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-2">
                            <p className="text-4xl md:text-5xl font-bold text-neutral-900 dark:text-white font-mono">
                                {formatTime(currentTime)}
                            </p>
                            <p className="text-neutral-500 dark:text-neutral-400">
                                {formatDate(currentTime)}
                            </p>
                            {isCheckedIn && checkInTime && (
                                <div className="flex items-center gap-4 mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                                    <div>
                                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Check-in</p>
                                        <p className="font-semibold text-neutral-900 dark:text-white">
                                            {formatTime(checkInTime)}
                                        </p>
                                    </div>
                                    <div className="w-px h-8 bg-neutral-200 dark:bg-neutral-700" />
                                    <div>
                                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Work Hours</p>
                                        <p className="font-semibold text-primary-600 dark:text-primary-400">
                                            {workHours}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col items-stretch md:items-end gap-3">
                            {!isCheckedIn ? (
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleCheckIn}
                                    disabled={isLoading}
                                    className="flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-green-500/25 hover:shadow-xl hover:shadow-green-500/30 transition-all disabled:opacity-50"
                                >
                                    {isLoading ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <LogIn className="w-5 h-5" />
                                    )}
                                    <span>Check In</span>
                                </motion.button>
                            ) : (
                                <>
                                    <div className="flex items-center gap-2 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 px-4 py-2 rounded-lg">
                                        <CheckCircle className="w-5 h-5" />
                                        <span className="font-medium">Checked In</span>
                                    </div>
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={handleCheckOut}
                                        disabled={isLoading}
                                        className="flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold rounded-xl shadow-lg shadow-red-500/25 hover:shadow-xl hover:shadow-red-500/30 transition-all disabled:opacity-50"
                                    >
                                        {isLoading ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <LogOut className="w-5 h-5" />
                                        )}
                                        <span>Check Out</span>
                                    </motion.button>
                                </>
                            )}
                        </div>
                    </div>
                </motion.div>

                {/* Upcoming Leaves */}
                <motion.div
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                    className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm"
                >
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                            Upcoming Leaves
                        </h2>
                        <Link
                            to="/leaves"
                            className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            View all
                        </Link>
                    </div>

                    <div className="space-y-3">
                        {upcomingLeaves.map((leave, index) => (
                            <div
                                key={index}
                                className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50"
                            >
                                <div className="flex items-center gap-3">
                                    <div className={cn(
                                        'w-10 h-10 rounded-lg flex items-center justify-center',
                                        leave.status === 'approved'
                                            ? 'bg-green-100 dark:bg-green-500/20'
                                            : 'bg-amber-100 dark:bg-amber-500/20'
                                    )}>
                                        <CalendarDays className={cn(
                                            'w-5 h-5',
                                            leave.status === 'approved'
                                                ? 'text-green-600 dark:text-green-400'
                                                : 'text-amber-600 dark:text-amber-400'
                                        )} />
                                    </div>
                                    <div>
                                        <p className="font-medium text-neutral-900 dark:text-white">
                                            {leave.date}
                                        </p>
                                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                                            {leave.type} • {leave.days} day{leave.days > 1 ? 's' : ''}
                                        </p>
                                    </div>
                                </div>
                                <span className={cn(
                                    'text-xs font-medium px-2 py-1 rounded-full capitalize',
                                    leave.status === 'approved'
                                        ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400'
                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
                                )}>
                                    {leave.status}
                                </span>
                            </div>
                        ))}

                        {upcomingLeaves.length === 0 && (
                            <p className="text-center text-neutral-500 dark:text-neutral-400 py-4">
                                No upcoming leaves
                            </p>
                        )}
                    </div>

                    <Link
                        to="/leaves"
                        className="mt-4 flex items-center justify-center gap-2 w-full py-3 border-2 border-dashed border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-600 dark:text-neutral-400 hover:border-primary-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Apply for Leave</span>
                    </Link>
                </motion.div>
            </div>

            {/* Announcements Section - New Addition */}
            <motion.div
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm"
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                        <Megaphone className="w-5 h-5 text-indigo-500" />
                        Company Announcements
                    </h2>
                </div>

                <div className="space-y-4">
                    {/* We will need to fetch data here. For now I will add the UI structure assuming data is available or add useQuery in component body. 
                       Wait, I should add useQuery at top level and pass data here or simply check length.
                       I cannot access 'announcements' variable if I don't define it. 
                       I should replace the whole file or multiple chunks. 
                       I'll replace the imports and component body top part separately. 
                   */}
                    {((announcements && announcements.length > 0) ? (
                        announcements.map((announcement: any) => (
                            <div key={announcement.id} className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800">
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="font-semibold text-neutral-900 dark:text-white">{announcement.title}</h3>
                                    <span className="text-xs text-neutral-500 dark:text-neutral-400">{new Date(announcement.createdAt).toLocaleDateString()}</span>
                                </div>
                                <p className="text-sm text-neutral-600 dark:text-neutral-300 line-clamp-2">{announcement.content}</p>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-6 text-neutral-500">No announcements yet.</div>
                    ))}
                </div>
            </motion.div>

            {/* Recent Activity */}
            <motion.div
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-6 shadow-sm"
            >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                        Recent Activity
                    </h2>
                    <Link
                        to="/activity"
                        className="flex items-center gap-1 text-sm text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        View all
                        <ChevronRight className="w-4 h-4" />
                    </Link>
                </div>

                <div className="space-y-0">
                    {activities.map((activity) => (
                        <ActivityItem key={activity.id} activity={activity} />
                    ))}
                </div>
            </motion.div>

            {/* Quick Actions FAB */}
            <div className="fixed bottom-6 right-6 z-40">
                <AnimatePresence>
                    {showFabMenu && (
                        <motion.div
                            initial="hidden"
                            animate="visible"
                            exit="hidden"
                            variants={containerVariants}
                            className="absolute bottom-16 right-0 flex flex-col gap-3 items-end"
                        >
                            {[
                                { label: 'Apply for Leave', icon: FileText, path: '/leaves' },
                                { label: 'My Payroll', icon: DollarSign, path: '/payroll' },
                                { label: 'View Attendance', icon: Calendar, path: '/attendance' },
                                { label: 'Update Profile', icon: User, path: '/profile' },
                            ].map((item, index) => (
                                <motion.div
                                    key={item.path}
                                    variants={menuItemVariants}
                                    custom={index}
                                >
                                    <Link
                                        to={item.path}
                                        onClick={() => setShowFabMenu(false)}
                                        className="flex items-center gap-3 px-4 py-2.5 bg-white dark:bg-neutral-800 rounded-xl shadow-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
                                    >
                                        <item.icon className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                        <span className="text-sm font-medium text-neutral-900 dark:text-white whitespace-nowrap">
                                            {item.label}
                                        </span>
                                    </Link>
                                </motion.div>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>

                <motion.button
                    variants={fabVariants}
                    initial="hidden"
                    animate="visible"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowFabMenu(!showFabMenu)}
                    className={cn(
                        'w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all',
                        showFabMenu
                            ? 'bg-neutral-900 dark:bg-white'
                            : 'bg-gradient-to-r from-primary-500 to-secondary-500'
                    )}
                >
                    {showFabMenu ? (
                        <X className="w-6 h-6 text-white dark:text-neutral-900" />
                    ) : (
                        <Plus className="w-6 h-6 text-white" />
                    )}
                </motion.button>
            </div>
        </div>
    );
}
