/**
 * Socket Event Emitters
 * 
 * Real-time event emitters for:
 * - Leave requests
 * - Attendance updates
 * - Notifications
 */

import { Server } from 'socket.io';

// =====================================
// LEAVE EVENTS
// =====================================

/**
 * Emit when a new leave request is created
 */
export const emitLeaveRequest = (
    io: Server,
    userId: string,
    data: {
        leaveId: string;
        leaveType: string;
        startDate: Date;
        endDate: Date;
        totalDays: number;
        status: string;
    }
): void => {
    io.to(`user_${userId}`).emit('leave-request-created', {
        type: 'leave-request-created',
        ...data,
        timestamp: new Date().toISOString(),
    });
};

/**
 * Emit when a leave request is updated (approved/rejected)
 */
export const emitLeaveUpdate = (
    io: Server,
    userId: string,
    data: {
        leaveId: string;
        status: string;
        reviewedBy?: string;
        comments?: string;
    }
): void => {
    io.to(`user_${userId}`).emit('leave-request-updated', {
        type: 'leave-request-updated',
        ...data,
        timestamp: new Date().toISOString(),
    });
};

// =====================================
// ATTENDANCE EVENTS
// =====================================

/**
 * Emit when attendance is marked (check-in/check-out)
 */
export const emitAttendanceMarked = (
    io: Server,
    userId: string,
    data: {
        attendanceId: string;
        action: 'check-in' | 'check-out';
        time: Date;
        isLate?: boolean;
        workHours?: number;
    }
): void => {
    io.to(`user_${userId}`).emit('attendance-marked', {
        type: 'attendance-marked',
        ...data,
        timestamp: new Date().toISOString(),
    });
};

// =====================================
// NOTIFICATION EVENTS
// =====================================

/**
 * Emit a notification to a specific user
 */
export const emitNotification = (
    io: Server,
    userId: string,
    notification: {
        id?: string;
        title: string;
        message: string;
        type: 'info' | 'success' | 'warning' | 'error';
        link?: string;
    }
): void => {
    io.to(`user_${userId}`).emit('notification', {
        ...notification,
        timestamp: new Date().toISOString(),
    });
};

/**
 * Broadcast to all connected admins
 */
export const emitToAdmins = (
    io: Server,
    event: string,
    data: Record<string, unknown>
): void => {
    io.to('admins').emit(event, {
        ...data,
        timestamp: new Date().toISOString(),
    });
};

/**
 * Broadcast to all HR users
 */
export const emitToHR = (
    io: Server,
    event: string,
    data: Record<string, unknown>
): void => {
    io.to('hr').emit(event, {
        ...data,
        timestamp: new Date().toISOString(),
    });
};

// =====================================
// SALARY EVENTS
// =====================================

/**
 * Emit when salary is credited
 */
export const emitSalaryCredited = (
    io: Server,
    userId: string,
    data: {
        salaryId: string;
        month: number;
        year: number;
        netSalary: number;
        paymentMethod: string;
    }
): void => {
    io.to(`user_${userId}`).emit('salary-credited', {
        type: 'salary-credited',
        ...data,
        timestamp: new Date().toISOString(),
    });
};

// =====================================
// HELPER FUNCTIONS
// =====================================

/**
 * Join user to their personal room and role-based rooms
 */
export const joinUserRooms = (
    socket: { join: (room: string) => void },
    userId: string,
    role: string
): void => {
    // Personal room
    socket.join(`user_${userId}`);

    // Role-based rooms
    if (role === 'admin') {
        socket.join('admins');
    }
    if (role === 'hr') {
        socket.join('hr');
    }
    if (role === 'admin' || role === 'hr') {
        socket.join('management');
    }
};

/**
 * Leave all rooms for a user
 */
export const leaveUserRooms = (
    socket: { leave: (room: string) => void },
    userId: string,
    role: string
): void => {
    socket.leave(`user_${userId}`);

    if (role === 'admin') {
        socket.leave('admins');
    }
    if (role === 'hr') {
        socket.leave('hr');
    }
    if (role === 'admin' || role === 'hr') {
        socket.leave('management');
    }
};

export default {
    emitLeaveRequest,
    emitLeaveUpdate,
    emitAttendanceMarked,
    emitNotification,
    emitToAdmins,
    emitToHR,
    emitSalaryCredited,
    joinUserRooms,
    leaveUserRooms,
};
