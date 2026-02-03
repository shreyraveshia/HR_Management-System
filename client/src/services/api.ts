/**
 * API Service - Axios Configuration
 * 
 * Centralized axios instance with interceptors for:
 * - Adding auth token to requests
 * - Handling errors globally
 * - Redirecting on auth failures
 */

import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

// Create axios instance with default config
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: true,
});

/**
 * Request interceptor
 * Adds Authorization header with Bearer token
 */
api.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        const token = localStorage.getItem('token');
        if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
            // console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url} - Token attached`);
        } else {
            // console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url} - No token found`);
        }
        return config;
    },
    (error) => {
        console.error('[API Request Error]', error);
        return Promise.reject(error);
    }
);

/**
 * Response interceptor
 * Handles errors and unauthorized responses
 */
api.interceptors.response.use(
    (response) => {
        // console.log(`[API Response] ${response.status} ${response.config.url}`);
        return response.data;
    },
    async (error: AxiosError<{ message?: string; errors?: Array<{ field: string; message: string }> | Record<string, string> }>) => {
        const message = error.response?.data?.message || 'Something went wrong';
        const status = error.response?.status;
        const url = error.config?.url;
        const errors = error.response?.data?.errors;

        console.error(`[API Error] ${status} ${url}:`, message);

        // Dynamically import toast to avoid circular dependencies
        const { default: toast } = await import('react-hot-toast');

        // Handle 401 Unauthorized
        if (status === 401) {
            console.warn('[API 401] Redirecting to signin and clearing auth state');
            localStorage.removeItem('token');
            localStorage.removeItem('dayflow-auth');
            toast.error('Session expired. Please login again.');
            // Use replace to avoid back button issues
            window.location.replace('/signin');
            return Promise.reject({ status, message, data: error.response?.data });
        }

        // Handle 403 Forbidden
        if (status === 403) {
            console.error('Access denied:', message);
            toast.error(message || 'Access denied');
        }

        // Handle validation errors (400 with errors array/object)
        if (status === 400 && errors) {
            if (Array.isArray(errors)) {
                // Array format: [{ field: 'email', message: 'Invalid email' }]
                errors.forEach((err) => {
                    toast.error(`${err.field}: ${err.message}`);
                });
            } else if (typeof errors === 'object') {
                // Object format: { email: 'Invalid email', password: 'Too short' }
                Object.entries(errors).forEach(([field, msg]) => {
                    toast.error(`${field}: ${msg}`);
                });
            }
        } else if (status && status >= 400 && status < 500) {
            // Other client errors
            toast.error(message);
        }

        // Handle 500 Server Error
        if (status && status >= 500) {
            console.error('Server error:', message);
            toast.error('Server error. Please try again later.');
        }

        // Handle network errors
        if (!status) {
            console.error('Network error:', error.message);
            toast.error('Network error. Please check your connection.');
        }

        return Promise.reject({
            status,
            message,
            data: error.response?.data,
        });
    }
);

export default api;

/**
 * Helper to extract error message from API errors
 */
export const getErrorMessage = (error: unknown): string => {
    if (typeof error === 'object' && error !== null) {
        if ('message' in error && typeof (error as { message: unknown }).message === 'string') {
            return (error as { message: string }).message;
        }
    }
    if (error instanceof Error) {
        return error.message;
    }
    return 'An unexpected error occurred';
};

/**
 * API Response types
 */
export interface ApiResponse<T = unknown> {
    success: boolean;
    message?: string;
    data?: T;
}

export interface PaginatedResponse<T> {
    success: boolean;
    data: T[];
    pagination: {
        total: number;
        page: number;
        pages: number;
        limit: number;
        hasNext: boolean;
        hasPrev: boolean;
    };
}
