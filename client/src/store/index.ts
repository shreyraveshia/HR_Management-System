/**
 * Stores Index
 * 
 * Central export for all Zustand stores
 */

export { useAuthStore, selectUser, selectIsAuthenticated, selectIsLoading, selectUserRole, selectIsAdmin } from './authStore';
export { useThemeStore, selectTheme, selectResolvedTheme, selectIsDark } from './themeStore';
export {
    useNotificationStore,
    notifySuccess,
    notifyError,
    notifyInfo,
    notifyWarning,
    selectNotifications,
    selectUnreadCount,
    selectUnreadNotifications,
} from './notificationStore';
export type { AppNotification as Notification } from './notificationStore';
