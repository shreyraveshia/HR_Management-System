/**
 * Sidebar Component
 * 
 * Navigation sidebar with links based on user role
 */

import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    Users,
    Clock,
    Calendar,
    DollarSign,
    BarChart3,
    UserCircle,
    Settings,
    X,
    Briefcase,
    Megaphone,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/utils/cn';

interface SidebarProps {
    isOpen: boolean;
    mobileOpen: boolean;
    onMobileClose: () => void;
}

interface NavItem {
    name: string;
    path: string;
    icon: React.ReactNode;
    roles?: string[];
}

const employeeNavItems: NavItem[] = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { name: 'My Attendance', path: '/attendance', icon: <Clock className="w-5 h-5" /> },
    { name: 'My Leaves', path: '/leaves', icon: <Calendar className="w-5 h-5" /> },
    { name: 'My Payroll', path: '/payroll', icon: <DollarSign className="w-5 h-5" /> },
    { name: 'Company Calendar', path: '/admin/calendar', icon: <Calendar className="w-5 h-5" /> },
    { name: 'Profile', path: '/profile', icon: <UserCircle className="w-5 h-5" /> },
];

const adminNavItems: NavItem[] = [
    { name: 'Admin Dashboard', path: '/admin', icon: <LayoutDashboard className="w-5 h-5" /> },
    { name: 'Employees', path: '/admin/employees', icon: <Users className="w-5 h-5" /> },
    { name: 'Attendance', path: '/admin/attendance', icon: <Clock className="w-5 h-5" /> },
    { name: 'Leave Approvals', path: '/admin/leaves', icon: <Calendar className="w-5 h-5" /> },
    { name: 'Payroll', path: '/admin/payroll', icon: <DollarSign className="w-5 h-5" /> },
    { name: 'Announcements', path: '/admin/announcements', icon: <Megaphone className="w-5 h-5" /> },
    { name: 'Company Calendar', path: '/admin/calendar', icon: <Calendar className="w-5 h-5" /> },
    { name: 'Analytics', path: '/admin/analytics', icon: <BarChart3 className="w-5 h-5" /> },
];

export default function Sidebar({ isOpen, mobileOpen, onMobileClose }: SidebarProps) {
    const { user } = useAuthStore();
    const isAdmin = user?.role === 'admin' || user?.role === 'hr';

    const navItems = isAdmin ? [...adminNavItems, ...employeeNavItems.slice(1)] : employeeNavItems;

    return (
        <>
            {/* Desktop sidebar */}
            <aside
                className={cn(
                    'fixed left-0 top-0 z-40 h-screen bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 transition-all duration-300 hidden lg:block',
                    isOpen ? 'w-64' : 'w-20'
                )}
            >
                <SidebarContent isOpen={isOpen} navItems={navItems} />
            </aside>

            {/* Mobile sidebar */}
            <aside
                className={cn(
                    'fixed left-0 top-0 z-50 h-screen w-64 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 transition-transform duration-300 lg:hidden',
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                )}
            >
                <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800">
                    <span className="text-lg font-bold gradient-text">Dayflow</span>
                    <button
                        onClick={onMobileClose}
                        className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <SidebarContent isOpen={true} navItems={navItems} onItemClick={onMobileClose} />
            </aside>
        </>
    );
}

interface SidebarContentProps {
    isOpen: boolean;
    navItems: NavItem[];
    onItemClick?: () => void;
}

function SidebarContent({ isOpen, navItems, onItemClick }: SidebarContentProps) {
    return (
        <div className="flex flex-col h-full">
            {/* Logo */}
            <div className={cn(
                'p-4 border-b border-neutral-200 dark:border-neutral-800 hidden lg:flex items-center gap-3',
                !isOpen && 'justify-center'
            )}>
                <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center">
                    <Briefcase className="w-5 h-5 text-white" />
                </div>
                {isOpen && (
                    <span className="text-xl font-bold gradient-text">Dayflow</span>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {navItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={onItemClick}
                        className={({ isActive }) =>
                            cn(
                                'sidebar-link',
                                isActive && 'sidebar-link-active',
                                !isOpen && 'justify-center px-0'
                            )
                        }
                    >
                        {item.icon}
                        {isOpen && <span>{item.name}</span>}
                    </NavLink>
                ))}
            </nav>

            {/* Footer */}
            <div className="p-3 border-t border-neutral-200 dark:border-neutral-800">
                <NavLink
                    to="/settings"
                    onClick={onItemClick}
                    className={cn(
                        'sidebar-link',
                        !isOpen && 'justify-center px-0'
                    )}
                >
                    <Settings className="w-5 h-5" />
                    {isOpen && <span>Settings</span>}
                </NavLink>
            </div>
        </div>
    );
}
