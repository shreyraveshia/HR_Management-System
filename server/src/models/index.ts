/**
 * Models Index
 * 
 * Export all Mongoose models from a single entry point
 */

export { default as User } from './User.model';
export type { IUser, IUserDocument } from './User.model';

export { default as Attendance } from './Attendance.model';
export type { IAttendance, IAttendanceDocument, IAttendanceStats } from './Attendance.model';

export { default as Leave } from './Leave.model';
export type { ILeave, ILeaveDocument, ILeaveBalance } from './Leave.model';

export { default as Salary } from './Salary.model';
export type { ISalary, ISalaryDocument, ISalarySlip } from './Salary.model';

export { default as Notification } from './Notification.model';
export type { INotification, INotificationDocument, NotificationType } from './Notification.model';
