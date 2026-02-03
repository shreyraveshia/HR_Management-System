/**
 * Role-Based Route Component
 * 
 * Protects routes based on user role
 */

import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { LoadingSpinner } from '@/components/common';

interface RoleBasedRouteProps {
    allowedRoles: ('admin' | 'hr' | 'employee' | 'manager')[];
    redirectTo?: string;
}

export default function RoleBasedRoute({
    allowedRoles,
    redirectTo = '/dashboard'
}: RoleBasedRouteProps) {
    const { user, isAuthenticated, isLoading } = useAuthStore();

    // Show loading while checking auth state
    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-900">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    // Redirect to sign in if not authenticated
    if (!isAuthenticated) {
        return <Navigate to="/signin" replace />;
    }

    // Redirect if user role is not allowed
    if (!user || !allowedRoles.includes(user.role)) {
        return <Navigate to={redirectTo} replace />;
    }

    return <Outlet />;
}
