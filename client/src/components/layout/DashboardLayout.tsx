/**
 * Dashboard Layout Component
 * 
 * Main layout with sidebar, header, and content area
 */

import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Home,
    User,
    Calendar,
    Briefcase,
    LogOut,
    Menu,
    X,
    LayoutDashboard,
    Users,
    ClipboardCheck,
    FileText,
    DollarSign,
    BarChart3,
    Moon,
    Sun,
    ChevronDown,
    Search,
    Settings,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { cn } from '@/utils/cn';
import { useSocket } from '@/hooks/useSocket';
import NotificationPanel from './NotificationPanel';

// =====================================
// NAVIGATION CONFIG
// =====================================

interface NavItem {
    label: string;
    path: string;
    icon: React.ElementType;
}

const employeeNavItems: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: Home },
    { label: 'Profile', path: '/profile', icon: User },
    { label: 'Attendance', path: '/attendance', icon: Calendar },
    { label: 'My Leaves', path: '/leaves', icon: Briefcase },
];

const adminNavItems: NavItem[] = [
    { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { label: 'Employees', path: '/admin/employees', icon: Users },
    { label: 'Attendance', path: '/admin/attendance', icon: ClipboardCheck },
    { label: 'Leave Requests', path: '/admin/leaves', icon: FileText },
    { label: 'Payroll', path: '/admin/payroll', icon: DollarSign },
    { label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
];

// =====================================
// ANIMATION VARIANTS
// =====================================

const sidebarVariants = {
    open: {
        x: 0,
        transition: { type: 'spring' as const, stiffness: 300, damping: 30 },
    },
    closed: {
        x: '-100%',
        transition: { type: 'spring' as const, stiffness: 300, damping: 30 },
    },
};

const overlayVariants = {
    open: { opacity: 1 },
    closed: { opacity: 0 },
};

// =====================================
// SIDEBAR COMPONENT
// =====================================

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
    navItems: NavItem[];
    user: {
        personalDetails: { firstName: string; lastName: string };
        role: string;
        profilePicture?: string;
    } | null;
    onLogout: () => void;
}

function Sidebar({ isOpen, onClose, navItems, user, onLogout }: SidebarProps) {
    const location = useLocation();

    const getInitials = () => {
        if (!user) return 'U';
        const first = user.personalDetails?.firstName?.[0] || '';
        const last = user.personalDetails?.lastName?.[0] || '';
        return (first + last).toUpperCase() || 'U';
    };

    const fullName = user
        ? `${user.personalDetails?.firstName || ''} ${user.personalDetails?.lastName || ''}`.trim() || 'User'
        : 'User';

    return (
        <>
            {/* Mobile Overlay */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        variants={overlayVariants}
                        initial="closed"
                        animate="open"
                        exit="closed"
                        onClick={onClose}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
                    />
                )}
            </AnimatePresence>

            {/* Sidebar */}
            <motion.aside
                variants={sidebarVariants}
                initial="closed"
                animate={isOpen ? 'open' : 'closed'}
                className={cn(
                    'fixed top-0 left-0 h-full w-72 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 z-50',
                    'lg:translate-x-0 lg:static lg:z-auto',
                    'flex flex-col'
                )}
            >
                {/* Logo */}
                <div className="h-16 flex items-center justify-between px-6 border-b border-neutral-200 dark:border-neutral-800">
                    <Link to="/" className="flex items-center gap-2">
                        <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center">
                            <Briefcase className="w-5 h-5 text-white" />
                        </div>
                        <span className="font-bold text-xl font-heading text-neutral-900 dark:text-white">
                            Dayflow
                        </span>
                    </Link>
                    <button
                        onClick={onClose}
                        className="lg:hidden p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                        <X className="w-5 h-5 text-neutral-500" />
                    </button>
                </div>

                {/* User Info */}
                <div className="p-4 border-b border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-semibold">
                            {user?.profilePicture ? (
                                <img
                                    src={user.profilePicture}
                                    alt={fullName}
                                    className="w-full h-full rounded-full object-cover"
                                />
                            ) : (
                                getInitials()
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-medium text-neutral-900 dark:text-white truncate">
                                {fullName}
                            </p>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 capitalize">
                                {user?.role || 'User'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={onClose}
                                className={cn(
                                    'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200',
                                    isActive
                                        ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400 border-l-4 border-primary-500 -ml-1 pl-5'
                                        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
                                )}
                            >
                                <Icon className="w-5 h-5" />
                                <span className="font-medium">{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* Logout Button */}
                <div className="p-4 border-t border-neutral-200 dark:border-neutral-800">
                    <button
                        onClick={onLogout}
                        className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                    >
                        <LogOut className="w-5 h-5" />
                        <span className="font-medium">Logout</span>
                    </button>
                </div>
            </motion.aside>
        </>
    );
}

// =====================================
// HEADER COMPONENT
// =====================================

interface HeaderProps {
    onMenuClick: () => void;
}

function Header({ onMenuClick, isConnected }: HeaderProps & { isConnected: boolean }) {
    const { user, logout } = useAuthStore();
    const { resolvedTheme, toggleTheme } = useThemeStore();
    const navigate = useNavigate();
    const [showUserMenu, setShowUserMenu] = useState(false);

    const getInitials = () => {
        if (!user) return 'U';
        const first = user.personalDetails?.firstName?.[0] || '';
        const last = user.personalDetails?.lastName?.[0] || '';
        return (first + last).toUpperCase() || 'U';
    };

    const handleLogout = () => {
        logout();
        toast.success('Logged out successfully');
        navigate('/signin');
    };

    return (
        <header className="h-16 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30">
            {/* Left: Menu Button + Search */}
            <div className="flex items-center gap-4">
                <button
                    onClick={onMenuClick}
                    className="lg:hidden p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                    <Menu className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                </button>

                {/* Search Bar */}
                <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl w-64 lg:w-80">
                    <Search className="w-4 h-4 text-neutral-400" />
                    <input
                        type="text"
                        placeholder="Search..."
                        className="bg-transparent border-none outline-none text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 w-full"
                    />
                </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
                {/* Connection Status */}
                {isConnected && (
                    <div className="flex items-center gap-2 text-sm text-green-600">
                        <div className="h-2 w-2 bg-green-600 rounded-full animate-pulse" />
                        <span className="hidden sm:inline">Live</span>
                    </div>
                )}

                {/* Theme Toggle */}
                <button
                    onClick={toggleTheme}
                    className="p-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    aria-label="Toggle theme"
                >
                    {resolvedTheme === 'dark' ? (
                        <Sun className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                    ) : (
                        <Moon className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                    )}
                </button>

                {/* Notifications */}
                <NotificationPanel />

                {/* User Menu */}
                <div className="relative">
                    <button
                        onClick={() => setShowUserMenu(!showUserMenu)}
                        className="flex items-center gap-2 p-1.5 pr-3 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-sm font-semibold">
                            {user?.profilePicture ? (
                                <img
                                    src={user.profilePicture}
                                    alt="Profile"
                                    className="w-full h-full rounded-full object-cover"
                                />
                            ) : (
                                getInitials()
                            )}
                        </div>
                        <ChevronDown className="w-4 h-4 text-neutral-400 hidden sm:block" />
                    </button>

                    {/* User Dropdown */}
                    <AnimatePresence>
                        {showUserMenu && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute right-0 mt-2 w-56 bg-white dark:bg-neutral-800 rounded-xl shadow-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden"
                            >
                                <div className="p-3 border-b border-neutral-200 dark:border-neutral-700">
                                    <p className="font-medium text-neutral-900 dark:text-white">
                                        {user?.personalDetails?.firstName} {user?.personalDetails?.lastName}
                                    </p>
                                    <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
                                </div>
                                <div className="p-2">
                                    <Link
                                        to="/profile"
                                        onClick={() => setShowUserMenu(false)}
                                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
                                    >
                                        <User className="w-4 h-4" />
                                        <span className="text-sm">Profile</span>
                                    </Link>
                                    <Link
                                        to="/settings"
                                        onClick={() => setShowUserMenu(false)}
                                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
                                    >
                                        <Settings className="w-4 h-4" />
                                        <span className="text-sm">Settings</span>
                                    </Link>
                                </div>
                                <div className="p-2 border-t border-neutral-200 dark:border-neutral-700">
                                    <button
                                        onClick={handleLogout}
                                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                                    >
                                        <LogOut className="w-4 h-4" />
                                        <span className="text-sm">Logout</span>
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Click outside handler */}
            {showUserMenu && (
                <div
                    className="fixed inset-0 z-[-1]"
                    onClick={() => setShowUserMenu(false)}
                />
            )}
        </header>
    );
}

// =====================================
// MAIN LAYOUT COMPONENT
// =====================================

export default function DashboardLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { user, logout } = useAuthStore();
    console.log('DashboardLayout Mounted. User:', user?.email, 'Role:', user?.role);
    const navigate = useNavigate();

    // Initialize socket connection for real-time updates
    const { isConnected } = useSocket();

    // Close sidebar on route change (mobile)
    const location = useLocation();
    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname]);

    // Close sidebar on resize to desktop
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 1024) {
                setSidebarOpen(false);
            }
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const handleLogout = () => {
        logout();
        toast.success('Logged out successfully');
        navigate('/signin');
    };

    // Determine nav items based on role
    const isAdmin = user?.role === 'admin' || user?.role === 'hr';
    const navItems = isAdmin ? adminNavItems : employeeNavItems;

    return (
        <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex">
            {/* Sidebar - Always visible on desktop */}
            <div className="hidden lg:block">
                <Sidebar
                    isOpen={true}
                    onClose={() => { }}
                    navItems={navItems}
                    user={user}
                    onLogout={handleLogout}
                />
            </div>

            {/* Mobile Sidebar */}
            <div className="lg:hidden">
                <Sidebar
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    navItems={navItems}
                    user={user}
                    onLogout={handleLogout}
                />
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
                <Header onMenuClick={() => setSidebarOpen(true)} isConnected={isConnected} />

                <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <Outlet />
                    </motion.div>
                </main>

                {/* Footer */}
                <footer className="py-4 px-6 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                    <p className="text-center text-sm text-neutral-500 dark:text-neutral-400">
                        © {new Date().getFullYear()} Dayflow HRMS. All rights reserved.
                    </p>
                </footer>
            </div>
        </div>
    );
}
