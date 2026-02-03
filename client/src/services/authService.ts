/**
 * Auth Service
 * 
 * API calls for authentication and user account management
 */

import api from './api';

// =====================================
// TYPES
// =====================================

export interface SignUpData {
    email: string;
    password: string;
    personalDetails: {
        firstName: string;
        lastName: string;
        phone?: string;
    };
}

export interface SignInData {
    email: string;
    password: string;
}

export interface AuthResponse {
    success: boolean;
    message: string;
    user: {
        _id: string;
        email: string;
        employeeId: string;
        role: string;
        isActive: boolean;
        isVerified: boolean;
        personalDetails: {
            firstName: string;
            lastName: string;
        };
        jobDetails: {
            designation: string;
            department: string;
        };
        profilePicture?: string;
    };
    token: string;
}

// =====================================
// SERVICE METHODS
// =====================================

export const authService = {
    /**
     * Register a new user
     */
    signUp: async (data: SignUpData): Promise<AuthResponse> => {
        return await api.post('/auth/signup', data);
    },

    /**
     * Sign in with email and password
     */
    signIn: async (data: SignInData): Promise<AuthResponse> => {
        const response = await api.post('/auth/login', data);
        const authRes = response as unknown as AuthResponse;
        if (authRes.token) {
            localStorage.setItem('token', authRes.token);
        }
        return authRes;
    },

    /**
     * Sign out and clear local storage
     */
    signOut: async (): Promise<void> => {
        try {
            await api.post('/auth/logout');
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('dayflow-auth');
        }
    },

    /**
     * Get current authenticated user
     */
    getCurrentUser: async (): Promise<AuthResponse> => {
        return await api.get('/auth/me');
    },

    /**
     * Update user profile
     */
    updateProfile: async (data: Partial<SignUpData>): Promise<AuthResponse> => {
        return await api.put('/auth/profile', data);
    },

    /**
     * Change password
     */
    changePassword: async (
        currentPassword: string,
        newPassword: string
    ): Promise<{ success: boolean; message: string }> => {
        return await api.put('/auth/change-password', {
            currentPassword,
            newPassword,
        });
    },

    /**
     * Request password reset email
     */
    forgotPassword: async (
        email: string
    ): Promise<{ success: boolean; message: string }> => {
        return await api.post('/auth/forgot-password', { email });
    },

    /**
     * Reset password with token
     */
    resetPassword: async (
        token: string,
        password: string
    ): Promise<{ success: boolean; message: string }> => {
        return await api.post(`/auth/reset-password/${token}`, { password });
    },

    /**
     * Verify email with token
     */
    verifyEmail: async (
        token: string
    ): Promise<{ success: boolean; message: string }> => {
        return await api.get(`/auth/verify-email/${token}`);
    },

    /**
     * Resend verification email
     */
    resendVerification: async (
        email: string
    ): Promise<{ success: boolean; message: string }> => {
        return await api.post('/auth/resend-verification', { email });
    },
};

export default authService;
