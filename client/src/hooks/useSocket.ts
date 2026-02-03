/**
 * Socket.io Hook
 * Real-time connection management and event handling
 */

import { useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import toast from 'react-hot-toast';

// Socket event types
interface LeaveRequestEvent {
    leaveId: string;
    employeeName: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    totalDays: number;
}

interface LeaveUpdateEvent {
    leaveId: string;
    status: 'approved' | 'rejected';
    leaveType: string;
    adminComments?: string;
}

interface AttendanceEvent {
    userId: string;
    date: string;
    status: string;
    checkIn?: string;
    checkOut?: string;
}

interface SalaryEvent {
    userId: string;
    month: string;
    year: number;
    netSalary: number;
}

interface NotificationEvent {
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
    link?: string;
}

export const useSocket = () => {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const { user, token } = useAuthStore();
    const { addNotification } = useNotificationStore();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!user || !token) return;

        // Connect to Socket.io server
        const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

        const newSocket = io(socketUrl, {
            auth: {
                token,
                userId: user._id,
            },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        // Connection handlers
        newSocket.on('connect', () => {
            console.log('✅ Socket connected:', newSocket.id);
            setIsConnected(true);

            // Join user-specific room
            newSocket.emit('join', user._id);

            // Join admin room
            if (user.role === 'admin' || user.role === 'hr') {
                newSocket.emit('join-admin');
            }
        });

        newSocket.on('disconnect', (reason) => {
            console.log('❌ Socket disconnected:', reason);
            setIsConnected(false);
        });

        newSocket.on('connect_error', (error) => {
            console.error('Socket connection error:', error.message);
            setIsConnected(false);
        });

        // =====================
        // Leave Request Events
        // =====================

        newSocket.on('leave-request-created', (data: LeaveRequestEvent) => {
            toast(`📝 ${data.employeeName} has applied for ${data.leaveType} leave`, {
                duration: 5000,
                icon: '📝',
            });

            addNotification({
                type: 'info',
                title: 'New Leave Request',
                message: `${data.employeeName} has applied for ${data.totalDays} days of ${data.leaveType} leave`,
                link: '/admin/leave-approvals',
            });

            // Invalidate queries
            queryClient.invalidateQueries({ queryKey: ['leaves'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        });

        newSocket.on('leave-request-updated', (data: LeaveUpdateEvent) => {
            if (data.status === 'approved') {
                toast.success('Your leave request has been approved! 🎉');
                addNotification({
                    type: 'success',
                    title: 'Leave Approved',
                    message: `Your ${data.leaveType} leave request has been approved`,
                    link: '/my-leaves',
                });
            } else if (data.status === 'rejected') {
                toast.error('Your leave request was rejected');
                addNotification({
                    type: 'error',
                    title: 'Leave Rejected',
                    message: data.adminComments
                        ? `Your ${data.leaveType} leave was rejected: ${data.adminComments}`
                        : `Your ${data.leaveType} leave request was rejected`,
                    link: '/my-leaves',
                });
            }

            // Invalidate queries
            queryClient.invalidateQueries({ queryKey: ['leaves'] });
            queryClient.invalidateQueries({ queryKey: ['leave-balance'] });
        });

        // =====================
        // Attendance Events
        // =====================

        newSocket.on('attendance-marked', (data: AttendanceEvent) => {
            const action = data.checkOut ? 'checked out' : 'checked in';
            toast.success(`Successfully ${action}!`);

            addNotification({
                type: 'success',
                title: 'Attendance Recorded',
                message: `You have ${action} at ${data.checkOut || data.checkIn}`,
                link: '/attendance',
            });

            queryClient.invalidateQueries({ queryKey: ['attendance'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        });

        newSocket.on('attendance-reminder', () => {
            toast("⏰ Don't forget to mark your attendance today!", {
                duration: 8000,
                icon: '⏰',
            });

            addNotification({
                type: 'warning',
                title: 'Attendance Reminder',
                message: "You haven't marked your attendance today",
                link: '/dashboard',
            });
        });

        // =====================
        // Salary Events
        // =====================

        newSocket.on('salary-processed', (data: SalaryEvent) => {
            toast.success('Your salary has been processed! 💰');

            addNotification({
                type: 'success',
                title: 'Salary Processed',
                message: `Your salary for ${data.month} ${data.year} has been processed. Net amount: ₹${data.netSalary.toLocaleString('en-IN')}`,
                link: '/payslips',
            });

            queryClient.invalidateQueries({ queryKey: ['salary'] });
        });

        newSocket.on('salary-slip-available', (data: { month: string; year: number }) => {
            addNotification({
                type: 'info',
                title: 'Salary Slip Available',
                message: `Your salary slip for ${data.month} ${data.year} is now available for download`,
                link: '/payslips',
            });
        });

        // =====================
        // General Notifications
        // =====================

        newSocket.on('notification', (data: NotificationEvent) => {
            addNotification({
                type: data.type,
                title: data.title,
                message: data.message,
                link: data.link,
            });

            // Show appropriate toast
            const toastConfig = {
                success: () => toast.success(data.message),
                error: () => toast.error(data.message),
                warning: () => toast(data.message, { icon: '⚠️' }),
                info: () => toast(data.message, { icon: 'ℹ️' }),
            };

            toastConfig[data.type]?.();
        });

        // =====================
        // Admin-specific Events
        // =====================

        if (user.role === 'admin' || user.role === 'hr') {
            newSocket.on('employee-joined', (data: { name: string; department: string }) => {
                toast.success(`New employee ${data.name} has joined!`);
                addNotification({
                    type: 'info',
                    title: 'New Employee',
                    message: `${data.name} has joined the ${data.department} team`,
                    link: '/admin/employees',
                });
            });

            newSocket.on('bulk-attendance-update', (data: { count: number; date: string }) => {
                addNotification({
                    type: 'info',
                    title: 'Attendance Updated',
                    message: `${data.count} attendance records updated for ${data.date}`,
                    link: '/admin/attendance',
                });
            });
        }

        setSocket(newSocket);

        // Cleanup on unmount
        return () => {
            console.log('🔌 Disconnecting socket...');
            newSocket.disconnect();
        };
    }, [user, token, addNotification, queryClient]);

    // Emit event helper
    const emit = useCallback((event: string, data?: unknown) => {
        if (socket?.connected) {
            socket.emit(event, data);
        }
    }, [socket]);

    return { socket, isConnected, emit };
};

export default useSocket;
