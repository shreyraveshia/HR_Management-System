/**
 * Dayflow HRMS - Main App Component
 * 
 * Sets up routing and global providers
 */

import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Layout
import DashboardLayout from './components/layout/DashboardLayout';

// Auth components
import ProtectedRoute from './components/auth/ProtectedRoute';
import RoleBasedRoute from './components/auth/RoleBasedRoute';

// Common components
import LoadingSpinner from './components/common/LoadingSpinner';

// Lazy load pages for code splitting
const LandingPage = lazy(() => import('./pages/LandingPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Auth pages
const SignIn = lazy(() => import('./pages/auth/SignIn'));
const SignUp = lazy(() => import('./pages/auth/SignUp'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

// Employee pages
const Dashboard = lazy(() => import('./pages/employee/Dashboard'));
const Profile = lazy(() => import('./pages/employee/Profile'));
const Attendance = lazy(() => import('./pages/employee/Attendance'));
const MyLeaves = lazy(() => import('./pages/employee/MyLeaves'));
const MyPayroll = lazy(() => import('./pages/employee/MyPayroll'));

// Admin pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const EmployeeManagement = lazy(() => import('./pages/admin/EmployeeManagement'));
const AttendanceManagement = lazy(() => import('./pages/admin/AttendanceManagement'));
const LeaveApprovals = lazy(() => import('./pages/admin/LeaveApprovals'));
const PayrollManagement = lazy(() => import('./pages/admin/PayrollManagement'));
const Announcements = lazy(() => import('./pages/admin/Announcements'));
const CalendarManagement = lazy(() => import('./pages/admin/CalendarManagement'));
const Analytics = lazy(() => import('./pages/admin/Analytics'));

// Loading fallback
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
    <LoadingSpinner size="lg" />
  </div>
);

function App() {
  return (
    <>
      {/* Toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--toast-bg, #fff)',
            color: 'var(--toast-color, #1e293b)',
            borderRadius: '12px',
            padding: '16px',
            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />

      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          {/* Protected employee routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/leaves" element={<MyLeaves />} />
              <Route path="/payroll" element={<MyPayroll />} />
            </Route>
          </Route>

          {/* Admin/HR routes */}
          <Route element={<RoleBasedRoute allowedRoles={['admin', 'hr']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/employees" element={<EmployeeManagement />} />
              <Route path="/admin/attendance" element={<AttendanceManagement />} />
              <Route path="/admin/leaves" element={<LeaveApprovals />} />
              <Route path="/admin/payroll" element={<PayrollManagement />} />
              <Route path="/admin/announcements" element={<Announcements />} />
              <Route path="/admin/calendar" element={<CalendarManagement />} />
              <Route path="/admin/analytics" element={<Analytics />} />
            </Route>
          </Route>

          {/* 404 Not Found */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
