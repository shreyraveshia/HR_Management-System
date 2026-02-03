/**
 * Notification Store
 * Zustand store for managing notifications with persistence
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface AppNotification {
    id: string;
    type: NotificationType;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: Date;
    link?: string;
}

interface NotificationState {
    notifications: AppNotification[];
    unreadCount: number;

    // Actions
    addNotification: (notification: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void;
    markAsRead: (id: string) => void;
    markAllAsRead: () => void;
    removeNotification: (id: string) => void;
    clearAll: () => void;
}

export const useNotificationStore = create<NotificationState>()(
    persist(
        (set) => ({
            notifications: [],
            unreadCount: 0,

            addNotification: (notification) => {
                const newNotification: AppNotification = {
                    ...notification,
                    id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
                    isRead: false,
                    createdAt: new Date(),
                };

                set((state) => ({
                    notifications: [newNotification, ...state.notifications].slice(0, 50), // Keep max 50 notifications
                    unreadCount: state.unreadCount + 1,
                }));
            },

            markAsRead: (id) => {
                set((state) => {
                    const notification = state.notifications.find((n) => n.id === id);
                    if (!notification || notification.isRead) return state;

                    return {
                        notifications: state.notifications.map((n) =>
                            n.id === id ? { ...n, isRead: true } : n
                        ),
                        unreadCount: Math.max(0, state.unreadCount - 1),
                    };
                });
            },

            markAllAsRead: () => {
                set((state) => ({
                    notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
                    unreadCount: 0,
                }));
            },

            removeNotification: (id) => {
                set((state) => {
                    const notification = state.notifications.find((n) => n.id === id);
                    return {
                        notifications: state.notifications.filter((n) => n.id !== id),
                        unreadCount: notification && !notification.isRead
                            ? Math.max(0, state.unreadCount - 1)
                            : state.unreadCount,
                    };
                });
            },

            clearAll: () => {
                set({ notifications: [], unreadCount: 0 });
            },
        }),
        {
            name: 'dayflow-notifications',
            partialize: (state) => ({
                notifications: state.notifications.slice(0, 20), // Persist only last 20
                unreadCount: state.unreadCount,
            }),
        }
    )
);

// =====================================
// SELECTORS
// =====================================

export const selectNotifications = (state: NotificationState) => state.notifications;
export const selectUnreadCount = (state: NotificationState) => state.unreadCount;
export const selectUnreadNotifications = (state: NotificationState) =>
    state.notifications.filter((n) => !n.isRead);

// =====================================
// HELPER ACTIONS
// =====================================

export const notifySuccess = (title: string, message: string, link?: string) =>
    useNotificationStore.getState().addNotification({ type: 'success', title, message, link });

export const notifyError = (title: string, message: string, link?: string) =>
    useNotificationStore.getState().addNotification({ type: 'error', title, message, link });

export const notifyInfo = (title: string, message: string, link?: string) =>
    useNotificationStore.getState().addNotification({ type: 'info', title, message, link });

export const notifyWarning = (title: string, message: string, link?: string) =>
    useNotificationStore.getState().addNotification({ type: 'warning', title, message, link });

export default useNotificationStore;
