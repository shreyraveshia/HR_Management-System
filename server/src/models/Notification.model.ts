/**
 * Notification Model
 * 
 * Manages user notifications with:
 * - Multiple notification types
 * - Read/unread status tracking
 * - Auto-deletion after 30 days (TTL index)
 * - Bulk operations for marking read
 */

import mongoose, { Document, Model, Schema, Types } from 'mongoose';

// =====================================
// INTERFACES
// =====================================

/**
 * Notification types
 */
export type NotificationType =
    | 'leave_approved'
    | 'leave_rejected'
    | 'leave_requested'
    | 'salary_processed'
    | 'attendance_marked'
    | 'system'
    | 'announcement';

/**
 * Notification document interface
 */
export interface INotification {
    userId: Types.ObjectId;
    type: NotificationType;
    title: string;
    message: string;
    isRead: boolean;
    link?: string;
    metadata?: Record<string, unknown>;
    createdAt: Date;
}

/**
 * Notification document type
 */
export interface INotificationDocument extends Document, INotification { }

/**
 * Notification model static methods
 */
interface INotificationModel extends Model<INotificationDocument> {
    /**
     * Mark a single notification as read
     */
    markAsRead(notificationId: Types.ObjectId | string): Promise<INotificationDocument | null>;

    /**
     * Mark all notifications as read for a user
     */
    markAllAsRead(userId: Types.ObjectId | string): Promise<number>;

    /**
     * Get unread notification count for a user
     */
    getUnreadCount(userId: Types.ObjectId | string): Promise<number>;

    /**
     * Get recent notifications for a user
     */
    getRecentNotifications(
        userId: Types.ObjectId | string,
        limit?: number
    ): Promise<INotificationDocument[]>;

    /**
     * Create a notification helper
     */
    createNotification(
        userId: Types.ObjectId | string,
        type: NotificationType,
        title: string,
        message: string,
        options?: {
            link?: string;
            metadata?: Record<string, unknown>;
        }
    ): Promise<INotificationDocument>;
}

// =====================================
// SCHEMA
// =====================================

const notificationSchema = new Schema<INotificationDocument, INotificationModel>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
            index: true,
        },
        type: {
            type: String,
            enum: {
                values: [
                    'leave_approved',
                    'leave_rejected',
                    'leave_requested',
                    'salary_processed',
                    'attendance_marked',
                    'system',
                    'announcement',
                ],
                message: 'Invalid notification type',
            },
            required: [true, 'Notification type is required'],
        },
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
            maxlength: [100, 'Title cannot exceed 100 characters'],
        },
        message: {
            type: String,
            required: [true, 'Message is required'],
            trim: true,
            maxlength: [500, 'Message cannot exceed 500 characters'],
        },
        isRead: {
            type: Boolean,
            default: false,
            index: true,
        },
        link: {
            type: String,
            trim: true,
            default: '',
        },
        metadata: {
            type: Schema.Types.Mixed,
            default: {},
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false }, // Only need createdAt
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// =====================================
// INDEXES
// =====================================

// Compound index for efficient queries
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, createdAt: -1 });

// TTL index - auto-delete notifications after 30 days
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

// =====================================
// STATIC METHODS
// =====================================

/**
 * Mark a single notification as read
 */
notificationSchema.statics.markAsRead = async function (
    notificationId: Types.ObjectId | string
): Promise<INotificationDocument | null> {
    return this.findByIdAndUpdate(
        notificationId,
        { isRead: true },
        { new: true }
    );
};

/**
 * Mark all notifications as read for a user
 */
notificationSchema.statics.markAllAsRead = async function (
    userId: Types.ObjectId | string
): Promise<number> {
    const result = await this.updateMany(
        {
            userId: new Types.ObjectId(userId.toString()),
            isRead: false,
        },
        { isRead: true }
    );
    return result.modifiedCount;
};

/**
 * Get unread notification count
 */
notificationSchema.statics.getUnreadCount = async function (
    userId: Types.ObjectId | string
): Promise<number> {
    return this.countDocuments({
        userId: new Types.ObjectId(userId.toString()),
        isRead: false,
    });
};

/**
 * Get recent notifications for a user
 */
notificationSchema.statics.getRecentNotifications = async function (
    userId: Types.ObjectId | string,
    limit: number = 20
): Promise<INotificationDocument[]> {
    return this.find({
        userId: new Types.ObjectId(userId.toString()),
    })
        .sort({ createdAt: -1 })
        .limit(limit);
};

/**
 * Create a notification with helper method
 */
notificationSchema.statics.createNotification = async function (
    userId: Types.ObjectId | string,
    type: NotificationType,
    title: string,
    message: string,
    options?: {
        link?: string;
        metadata?: Record<string, unknown>;
    }
): Promise<INotificationDocument> {
    return this.create({
        userId: new Types.ObjectId(userId.toString()),
        type,
        title,
        message,
        link: options?.link || '',
        metadata: options?.metadata || {},
    });
};

// =====================================
// EXPORT
// =====================================

const Notification = mongoose.model<INotificationDocument, INotificationModel>(
    'Notification',
    notificationSchema
);

export default Notification;
