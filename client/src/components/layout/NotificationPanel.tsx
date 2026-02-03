/**
 * Notification Panel Component
 * Dropdown panel for viewing and managing notifications
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Check, Trash2, X, ExternalLink } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

import { useNotificationStore, type AppNotification as Notification, type NotificationType } from '@/store/notificationStore';
import { cn } from '@/utils/cn';

const NOTIFICATION_ICONS: Record<NotificationType, string> = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️',
};

const NOTIFICATION_COLORS: Record<NotificationType, string> = {
    success: 'border-l-green-500',
    error: 'border-l-red-500',
    warning: 'border-l-amber-500',
    info: 'border-l-blue-500',
};

function NotificationItem({
    notification,
    onMarkRead,
    onRemove,
    onNavigate
}: {
    notification: Notification;
    onMarkRead: () => void;
    onRemove: () => void;
    onNavigate: () => void;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className={cn(
                'p-4 border-b border-neutral-100 dark:border-neutral-800 border-l-4 cursor-pointer transition-colors',
                NOTIFICATION_COLORS[notification.type],
                !notification.isRead
                    ? 'bg-blue-50/50 dark:bg-blue-500/5'
                    : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
            )}
            onClick={onMarkRead}
        >
            <div className="flex items-start gap-3">
                <span className="text-xl flex-shrink-0 mt-0.5">
                    {NOTIFICATION_ICONS[notification.type]}
                </span>

                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                        <p className={cn(
                            'text-sm',
                            !notification.isRead ? 'font-semibold text-neutral-900 dark:text-white' : 'font-medium text-neutral-700 dark:text-neutral-300'
                        )}>
                            {notification.title}
                        </p>
                        <button
                            onClick={(e) => { e.stopPropagation(); onRemove(); }}
                            className="p-1 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <X className="w-3 h-3 text-neutral-400" />
                        </button>
                    </div>

                    <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-2">
                        {notification.message}
                    </p>

                    <div className="flex items-center justify-between mt-2">
                        <p className="text-xs text-neutral-400 dark:text-neutral-500">
                            {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                        </p>

                        {notification.link && (
                            <button
                                onClick={(e) => { e.stopPropagation(); onNavigate(); }}
                                className="flex items-center gap-1 text-xs text-primary-600 dark:text-primary-400 hover:underline"
                            >
                                View <ExternalLink className="w-3 h-3" />
                            </button>
                        )}
                    </div>
                </div>

                {!notification.isRead && (
                    <span className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-2" />
                )}
            </div>
        </motion.div>
    );
}

export default function NotificationPanel() {
    const [isOpen, setIsOpen] = useState(false);
    const navigate = useNavigate();

    const {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        removeNotification,
        clearAll,
    } = useNotificationStore();

    const handleNavigate = (notification: Notification) => {
        if (notification.link) {
            navigate(notification.link);
            setIsOpen(false);
        }
        if (!notification.isRead) {
            markAsRead(notification.id);
        }
    };

    return (
        <div className="relative">
            {/* Trigger Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
                <Bell className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />

                {unreadCount > 0 && (
                    <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-xs font-bold text-white bg-red-500 rounded-full"
                    >
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </motion.span>
                )}
            </button>

            {/* Dropdown Panel */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Backdrop */}
                        <div
                            className="fixed inset-0 z-40"
                            onClick={() => setIsOpen(false)}
                        />

                        {/* Panel */}
                        <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            transition={{ duration: 0.15 }}
                            className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-neutral-900 rounded-2xl shadow-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden z-50"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold text-neutral-900 dark:text-white">Notifications</h3>
                                    {unreadCount > 0 && (
                                        <span className="px-2 py-0.5 text-xs font-medium text-primary-600 dark:text-primary-400 bg-primary-100 dark:bg-primary-500/20 rounded-full">
                                            {unreadCount} new
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-center gap-1">
                                    {unreadCount > 0 && (
                                        <button
                                            onClick={markAllAsRead}
                                            className="p-1.5 rounded-lg text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                            title="Mark all as read"
                                        >
                                            <Check className="w-4 h-4" />
                                        </button>
                                    )}
                                    {notifications.length > 0 && (
                                        <button
                                            onClick={clearAll}
                                            className="p-1.5 rounded-lg text-sm text-neutral-500 hover:text-red-600 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                            title="Clear all"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Notifications List */}
                            <div className="max-h-[400px] overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-12 px-4">
                                        <div className="w-16 h-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
                                            <Bell className="w-8 h-8 text-neutral-400" />
                                        </div>
                                        <p className="text-sm font-medium text-neutral-900 dark:text-white">
                                            No notifications
                                        </p>
                                        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                                            You're all caught up!
                                        </p>
                                    </div>
                                ) : (
                                    <AnimatePresence mode="popLayout">
                                        {notifications.map((notification) => (
                                            <NotificationItem
                                                key={notification.id}
                                                notification={notification}
                                                onMarkRead={() => markAsRead(notification.id)}
                                                onRemove={() => removeNotification(notification.id)}
                                                onNavigate={() => handleNavigate(notification)}
                                            />
                                        ))}
                                    </AnimatePresence>
                                )}
                            </div>

                            {/* Footer */}
                            {notifications.length > 0 && (
                                <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50">
                                    <button
                                        onClick={() => { navigate('/notifications'); setIsOpen(false); }}
                                        className="w-full text-center text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline"
                                    >
                                        View all notifications
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}
