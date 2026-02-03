/**
 * Header Component
 * 
 * Top navigation bar with user menu and notifications
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Menu,
    Bell,
    Search,
    Sun,
    Moon,
    ChevronLeft,
    ChevronRight,
    LogOut,
    User,
    Settings,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { cn } from '@/utils/cn';

interface HeaderProps {
    onMenuClick: () => void;
    onSidebarToggle: () => void;
    sidebarOpen: boolean;
}

export default function Header({
    onMenuClick,
    onSidebarToggle,
    sidebarOpen,
}: HeaderProps) {
    const { user, logout } = useAuthStore();
    const { theme, toggleTheme } = useThemeStore();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);

    const handleLogout = () => {
        logout();
        window.location.href = '/signin';
    };

    return (
        <header className="fixed top-0 right-0 left-0 lg:left-auto z-30 h-16 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
            <div className={cn(
                'h-full flex items-center justify-between px-4 lg:px-6 transition-all duration-300',
                sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'
            )}>
                {/* Left section */}
                <div className="flex items-center gap-4">
                    {/* Mobile menu button */}
                    <button
                        onClick={onMenuClick}
                        className="lg:hidden p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                        aria-label="Open menu"
                    >
                        <Menu className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                    </button>

                    {/* Desktop sidebar toggle */}
                    <button
                        onClick={onSidebarToggle}
                        className="hidden lg:flex p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                        aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                    >
                        {sidebarOpen ? (
                            <ChevronLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                        ) : (
                            <ChevronRight className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                        )}
                    </button>

                    {/* Search */}
                    <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg">
                        <Search className="w-4 h-4 text-neutral-400" />
                        <input
                            type="text"
                            placeholder="Search..."
                            className="bg-transparent border-none outline-none text-sm w-48 placeholder-neutral-400"
                        />
                    </div>
                </div>

                {/* Right section */}
                <div className="flex items-center gap-3">
                    {/* Theme toggle */}
                    <button
                        onClick={toggleTheme}
                        className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                        aria-label="Toggle theme"
                    >
                        {theme === 'dark' ? (
                            <Sun className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                        ) : (
                            <Moon className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                        )}
                    </button>

                    {/* Notifications */}
                    <div className="relative">
                        <button
                            onClick={() => setNotificationsOpen(!notificationsOpen)}
                            className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors relative"
                            aria-label="Notifications"
                        >
                            <Bell className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                            <span className="absolute top-1 right-1 w-2 h-2 bg-error-500 rounded-full" />
                        </button>

                        {notificationsOpen && (
                            <div className="dropdown-menu w-80 p-4">
                                <h3 className="font-semibold text-neutral-900 dark:text-white mb-3">
                                    Notifications
                                </h3>
                                <p className="text-sm text-neutral-500">No new notifications</p>
                            </div>
                        )}
                    </div>

                    {/* User menu */}
                    <div className="relative">
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                        >
                            <div className="avatar avatar-md">
                                {user?.profilePicture ? (
                                    <img
                                        src={user.profilePicture}
                                        alt={user.personalDetails.firstName}
                                        className="w-full h-full object-cover rounded-full"
                                    />
                                ) : (
                                    <span className="text-primary-600 font-medium">
                                        {user?.personalDetails.firstName?.charAt(0)}
                                        {user?.personalDetails.lastName?.charAt(0)}
                                    </span>
                                )}
                            </div>
                            <div className="hidden md:block text-left">
                                <p className="text-sm font-medium text-neutral-900 dark:text-white">
                                    {user?.personalDetails.firstName} {user?.personalDetails.lastName}
                                </p>
                                <p className="text-xs text-neutral-500 capitalize">{user?.role}</p>
                            </div>
                        </button>

                        {dropdownOpen && (
                            <div className="dropdown-menu">
                                <Link
                                    to="/profile"
                                    className="dropdown-item flex items-center gap-2"
                                    onClick={() => setDropdownOpen(false)}
                                >
                                    <User className="w-4 h-4" />
                                    Profile
                                </Link>
                                <Link
                                    to="/settings"
                                    className="dropdown-item flex items-center gap-2"
                                    onClick={() => setDropdownOpen(false)}
                                >
                                    <Settings className="w-4 h-4" />
                                    Settings
                                </Link>
                                <hr className="my-1 border-neutral-200 dark:border-neutral-700" />
                                <button
                                    onClick={handleLogout}
                                    className="dropdown-item flex items-center gap-2 w-full text-error-500"
                                >
                                    <LogOut className="w-4 h-4" />
                                    Sign Out
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}
