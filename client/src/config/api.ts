/**
 * API Configuration
 * 
 * Axios instance setup with:
 * - Base URL from environment
 * - Request interceptors (add auth token)
 * - Response interceptors (handle errors)
 * - Error handling utilities
 */

import axios, {
    type AxiosError,
    type AxiosInstance,
    type InternalAxiosRequestConfig,
    type AxiosResponse
} from 'axios';

// =====================================
// CONFIGURATION
// =====================================

/**
 * API Base URL from environment variables
 * Falls back to localhost for development
 */
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Create Axios instance with default configuration
 */
const api: AxiosInstance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000, // 10 second timeout
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: true, // Send cookies with requests
});

// =====================================
// REQUEST INTERCEPTOR
// =====================================

/**
 * Request interceptor to add authentication token
 * Retrieves token from localStorage and adds to Authorization header
 */
api.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        // Get token from localStorage
        const token = localStorage.getItem('dayflow_token');

        // If token exists, add to Authorization header
        if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        // Log requests in development
        if (import.meta.env.DEV) {
            console.log(`📤 API Request: ${config.method?.toUpperCase()} ${config.url}`);
        }

        return config;
    },
    (error: AxiosError) => {
        console.error('❌ Request Error:', error.message);
        return Promise.reject(error);
    }
);

// =====================================
// RESPONSE INTERCEPTOR
// =====================================

/**
 * Response interceptor to handle errors globally
 * Handles authentication errors, network errors, and other common issues
 */
api.interceptors.response.use(
    (response: AxiosResponse) => {
        // Log successful responses in development
        if (import.meta.env.DEV) {
            console.log(`📥 API Response: ${response.status} ${response.config.url}`);
        }

        return response;
    },
    (error: AxiosError<ApiErrorResponse>) => {
        // Handle different error scenarios
        if (error.response) {
            // Server responded with error status
            const { status, data } = error.response;

            switch (status) {
                case 401:
                    // Unauthorized - clear token and redirect to login
                    console.warn('🔒 Unauthorized - Token expired or invalid');
                    localStorage.removeItem('dayflow_token');
                    localStorage.removeItem('dayflow_user');
                    // Redirect to login (use event or router)
                    window.dispatchEvent(new CustomEvent('auth:logout'));
                    break;

                case 403:
                    // Forbidden - user doesn't have permission
                    console.warn('🚫 Forbidden - Insufficient permissions');
                    break;

                case 404:
                    // Not found
                    console.warn('🔍 Resource not found');
                    break;

                case 422:
                    // Validation error
                    console.warn('⚠️ Validation error:', data?.message);
                    break;

                case 500:
                    // Server error
                    console.error('💥 Server error:', data?.message);
                    break;

                default:
                    console.error(`❌ API Error (${status}):`, data?.message);
            }
        } else if (error.request) {
            // Request made but no response received (network error)
            console.error('🌐 Network Error: No response from server');
        } else {
            // Error setting up request
            console.error('❌ Request Setup Error:', error.message);
        }

        return Promise.reject(error);
    }
);

// =====================================
// ERROR TYPES
// =====================================

/**
 * Standard API error response structure
 */
export interface ApiErrorResponse {
    success: false;
    message: string;
    errors?: Record<string, string[]>;
    stack?: string;
}

/**
 * Standard API success response structure
 */
export interface ApiSuccessResponse<T = unknown> {
    success: true;
    message?: string;
    data: T;
}

/**
 * API Response type (success or error)
 */
export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse;

// =====================================
// ERROR UTILITIES
// =====================================

/**
 * Extract error message from API error
 * 
 * @param error - Axios error or unknown error
 * @returns Human-readable error message
 */
export const getErrorMessage = (error: unknown): string => {
    if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<ApiErrorResponse>;

        // Return API error message if available
        if (axiosError.response?.data?.message) {
            return axiosError.response.data.message;
        }

        // Return network error message
        if (axiosError.message === 'Network Error') {
            return 'Unable to connect to server. Please check your internet connection.';
        }

        // Return timeout error message
        if (axiosError.code === 'ECONNABORTED') {
            return 'Request timed out. Please try again.';
        }

        return axiosError.message;
    }

    // Return unknown error message
    if (error instanceof Error) {
        return error.message;
    }

    return 'An unexpected error occurred';
};

/**
 * Check if error is an authentication error
 * 
 * @param error - Axios error
 * @returns True if 401 or 403 error
 */
export const isAuthError = (error: unknown): boolean => {
    if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        return status === 401 || status === 403;
    }
    return false;
};

/**
 * Check if error is a validation error
 * 
 * @param error - Axios error
 * @returns True if 422 error
 */
export const isValidationError = (error: unknown): boolean => {
    if (axios.isAxiosError(error)) {
        return error.response?.status === 422;
    }
    return false;
};

/**
 * Get validation errors from API response
 * 
 * @param error - Axios error
 * @returns Object with field names and error messages
 */
export const getValidationErrors = (
    error: unknown
): Record<string, string[]> | null => {
    if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<ApiErrorResponse>;
        return axiosError.response?.data?.errors || null;
    }
    return null;
};

// =====================================
// EXPORT
// =====================================

export default api;
