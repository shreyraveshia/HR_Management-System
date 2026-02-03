/**
 * Authentication Controller
 * 
 * Handles all authentication-related operations:
 * - Signup, Login, Logout
 * - Email verification
 * - Password reset
 * - Profile management
 */

import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import crypto from 'crypto';
import User from '../models/User.model';
import { generateToken } from '../utils/generateToken';
import { sendVerificationEmail, sendPasswordResetEmail, sendEmail } from '../utils/sendEmail';
import { AppError } from '../middlewares/errorMiddleware';
import { AuthRequest } from '../middlewares/auth.middleware';
import { validationResult } from 'express-validator';

// =====================================
// INTERFACES
// =====================================

interface SignupBody {
    email: string;
    password: string;
    personalDetails: {
        firstName: string;
        lastName: string;
        phone?: string;
    };
    jobDetails: {
        department: string;
        designation: string;
        joiningDate?: Date;
    };
    role?: 'employee' | 'hr' | 'admin';
}

interface LoginBody {
    email: string;
    password: string;
}

interface UpdateProfileBody {
    personalDetails?: {
        phone?: string;
        address?: {
            street?: string;
            city?: string;
            state?: string;
            pincode?: string;
            country?: string;
        };
        emergencyContact?: {
            name?: string;
            relationship?: string;
            phone?: string;
        };
    };
    profilePicture?: string;
    preferences?: {
        theme?: 'light' | 'dark';
        notifications?: boolean;
        language?: string;
    };
}

// =====================================
// COOKIE OPTIONS
// =====================================

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

// =====================================
// CONTROLLERS
// =====================================

/**
 * @desc    Register new user
 * @route   POST /api/auth/signup
 * @access  Public
 */
export const signup = async (
    req: Request<object, object, SignupBody>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array(),
            });
            return;
        }

        const { email, password, personalDetails, jobDetails, role } = req.body;
        const temporaryPassword = password; // Store plain password for email

        // Check if user already exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            res.status(400).json({
                success: false,
                message: 'User with this email already exists',
            });
            return;
        }

        // Create user (password will be hashed by pre-save hook)
        const user = await User.create({
            email: email.toLowerCase(),
            password,
            personalDetails,
            jobDetails,
            role: role || 'employee',
            isVerified: true, // Auto-verify for hackathon
        });

        // Send welcome email
        if (process.env.EMAIL_USER) {
            try {
                await sendEmail({
                    to: user.email,
                    subject: 'Welcome to Dayflow HRMS',
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                            <div style="text-align: center; margin-bottom: 30px;">
                                <h1 style="color: #6366f1; margin: 0;">Welcome to Dayflow HRMS</h1>
                            </div>
                            
                            <p>Hello <strong>${user.personalDetails.firstName} ${user.personalDetails.lastName}</strong>,</p>
                            
                            <p>Your employee account has been successfully created. Welcome to the team! 🎉</p>
                            
                            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 30px 0;">
                                <h3 style="margin-top: 0; color: #374151;">Your Login Credentials</h3>
                                <table style="width: 100%; border-collapse: collapse;">
                                    <tr>
                                        <td style="padding: 8px 0;"><strong>Employee ID:</strong></td>
                                        <td style="padding: 8px 0;">${user.employeeId}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0;"><strong>Email:</strong></td>
                                        <td style="padding: 8px 0;">${user.email}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 8px 0;"><strong>Temporary Password:</strong></td>
                                        <td style="padding: 8px 0;"><code style="background: #e5e7eb; padding: 4px 8px; border-radius: 4px;">${temporaryPassword}</code></td>
                                    </tr>
                                </table>
                            </div>
                            
                            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
                                <p style="margin: 0;"><strong>⚠️ Important Security Notice:</strong></p>
                                <p style="margin: 10px 0 0 0;">Please change your password immediately after your first login for security purposes.</p>
                            </div>
                            
                            <div style="margin: 30px 0;">
                                <p><strong>How to get started:</strong></p>
                                <ol style="line-height: 1.8;">
                                    <li>Visit our HRMS portal: <a href="${process.env.CLIENT_URL}/signin" style="color: #6366f1;">${process.env.CLIENT_URL}/signin</a></li>
                                    <li>Log in using your email and temporary password</li>
                                    <li>Complete your profile information</li>
                                    <li>Explore the dashboard and available features</li>
                                </ol>
                            </div>
                            
                            <div style="margin: 30px 0;">
                                <p><strong>What you can do in the portal:</strong></p>
                                <ul style="line-height: 1.8;">
                                    <li>✅ Mark daily attendance (check-in/check-out)</li>
                                    <li>✅ Apply for leaves and track their status</li>
                                    <li>✅ View your salary details and download salary slips</li>
                                    <li>✅ Update your personal information</li>
                                    <li>✅ View company announcements</li>
                                </ul>
                            </div>
                            
                            <p>If you have any questions or need assistance, please contact the HR department.</p>
                            
                            <p style="margin-top: 30px;">Best regards,<br>
                            <strong>HR Team</strong><br>
                            Dayflow HRMS</p>
                            
                            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
                            
                            <p style="font-size: 12px; color: #6b7280; text-align: center;">
                                This is an automated email. Please do not reply to this message.
                            </p>
                        </div>
                    `,
                });
            } catch (emailError) {
                console.error('Failed to send welcome email:', emailError);
                // Continue execution - don't fail registration
            }
        }

        // Generate JWT token
        const token = generateToken(user._id.toString());

        // Set cookie
        res.cookie('token', token, cookieOptions);

        res.status(201).json({
            success: true,
            message: 'Employee created successfully. Welcome email has been sent.',
            token,
            user: {
                _id: user._id,
                employeeId: user.employeeId,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
                personalDetails: user.personalDetails,
                jobDetails: user.jobDetails,
                profilePicture: user.profilePicture,
                leaveBalance: user.leaveBalance,
                preferences: user.preferences,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (
    req: Request<object, object, LoginBody>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array(),
            });
            return;
        }

        const { email, password } = req.body;

        // Check if user exists
        const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

        if (!user) {
            res.status(401).json({
                success: false,
                message: 'Invalid email or password',
            });
            return;
        }

        // Check password
        const isPasswordMatch = await user.comparePassword(password);

        if (!isPasswordMatch) {
            res.status(401).json({
                success: false,
                message: 'Invalid email or password',
            });
            return;
        }

        // Check if email is verified (optional for hackathon)
        // if (!user.isVerified) {
        //   res.status(401).json({
        //     success: false,
        //     message: 'Please verify your email before logging in',
        //   });
        //   return;
        // }

        // Update last login
        user.lastLogin = new Date();
        await user.save({ validateBeforeSave: false });

        // Generate token
        const token = generateToken(user._id.toString());

        // Set cookie
        res.cookie('token', token, cookieOptions);

        res.status(200).json({
            success: true,
            message: 'Login successful',
            token,
            user: {
                _id: user._id,
                employeeId: user.employeeId,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
                personalDetails: user.personalDetails,
                jobDetails: user.jobDetails,
                profilePicture: user.profilePicture,
                leaveBalance: user.leaveBalance,
                preferences: user.preferences,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Verify email
 * @route   GET /api/auth/verify-email/:token
 * @access  Public
 */
export const verifyEmail = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const resetToken = req.params.token;
        const tokenString = String(resetToken);
        // Hash the token to match stored hash
        const hashedToken = crypto.createHash('sha256').update(tokenString).digest('hex');

        // Find user with this verification token
        const user = await User.findOne({
            verificationToken: hashedToken,
        });

        if (!user) {
            res.status(400).json({
                success: false,
                message: 'Invalid or expired verification token',
            });
            return;
        }

        // Verify user
        user.isVerified = true;
        user.verificationToken = undefined;
        await user.save({ validateBeforeSave: false });

        res.status(200).json({
            success: true,
            message: 'Email verified successfully. You can now login.',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get current logged-in user
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getCurrentUser = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const user = await User.findById(req.user?._id).select('-password');

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        res.status(200).json({
            success: true,
            user: {
                _id: user._id,
                employeeId: user.employeeId,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
                personalDetails: user.personalDetails,
                jobDetails: user.jobDetails,
                profilePicture: user.profilePicture,
                leaveBalance: user.leaveBalance,
                preferences: user.preferences,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Forgot password - send reset email
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { email } = req.body;

        if (!email) {
            res.status(400).json({
                success: false,
                message: 'Please provide an email address',
            });
            return;
        }

        const user = await User.findOne({ email: email.toLowerCase() });

        if (!user) {
            // Don't reveal if user exists
            res.status(200).json({
                success: true,
                message: 'If an account with that email exists, a password reset link has been sent',
            });
            return;
        }

        // Generate reset token
        const resetToken = user.generatePasswordResetToken();
        await user.save({ validateBeforeSave: false });

        // Send reset email
        try {
            await sendPasswordResetEmail(
                user.email,
                user.personalDetails.firstName,
                resetToken
            );

            res.status(200).json({
                success: true,
                message: 'Password reset link sent to your email',
            });
        } catch (emailError) {
            // If email fails, clear the reset token
            user.resetPasswordToken = undefined;
            user.resetPasswordExpire = undefined;
            await user.save({ validateBeforeSave: false });

            console.error('Email sending failed:', emailError);
            res.status(500).json({
                success: false,
                message: 'Failed to send reset email. Please try again later.',
            });
        }
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Reset password
 * @route   PUT /api/auth/reset-password/:token
 * @access  Public
 */
export const resetPassword = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!password) {
            res.status(400).json({
                success: false,
                message: 'Please provide a new password',
            });
            return;
        }

        if (password.length < 8) {
            res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters',
            });
            return;
        }

        const resetToken = req.params.token;
        const tokenString = String(resetToken);
        // Hash the token to match stored hash
        const hashedToken = crypto.createHash('sha256').update(tokenString).digest('hex');

        // Find user with valid reset token (not expired)
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpire: { $gt: Date.now() },
        });

        if (!user) {
            res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token',
            });
            return;
        }

        // Update password (will be hashed by pre-save hook)
        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password reset successful. You can now login with your new password.',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Logout user
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Clear cookie
        res.cookie('token', '', {
            httpOnly: true,
            expires: new Date(0),
        });

        res.status(200).json({
            success: true,
            message: 'Logged out successfully',
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
export const updateProfile = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const userId = req.user?._id;
        const updates: UpdateProfileBody = req.body;

        // Fields that cannot be updated through this endpoint
        const restrictedFields = ['email', 'employeeId', 'role', 'password', 'isVerified'];
        const bodyKeys = Object.keys(req.body);
        const hasRestrictedField = bodyKeys.some((key) => restrictedFields.includes(key));

        if (hasRestrictedField) {
            res.status(400).json({
                success: false,
                message: 'Cannot update email, employeeId, role, or password through this endpoint',
            });
            return;
        }

        const user = await User.findById(userId);

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        // Update personal details
        if (updates.personalDetails) {
            if (updates.personalDetails.phone !== undefined) {
                user.personalDetails.phone = updates.personalDetails.phone;
            }
            if (updates.personalDetails.address) {
                user.personalDetails.address = {
                    ...user.personalDetails.address,
                    ...updates.personalDetails.address,
                };
            }
            if (updates.personalDetails.emergencyContact) {
                user.personalDetails.emergencyContact = {
                    ...user.personalDetails.emergencyContact,
                    ...updates.personalDetails.emergencyContact,
                };
            }
        }

        // Update profile picture
        if (updates.profilePicture !== undefined) {
            user.profilePicture = updates.profilePicture;
        }

        // Update preferences
        if (updates.preferences) {
            user.preferences = {
                ...user.preferences,
                ...updates.preferences,
            };
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            user: {
                id: user._id,
                employeeId: user.employeeId,
                email: user.email,
                role: user.role,
                personalDetails: user.personalDetails,
                profilePicture: user.profilePicture,
                preferences: user.preferences,
            },
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Change password
 * @route   PUT /api/auth/change-password
 * @access  Private
 */
export const changePassword = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            res.status(400).json({
                success: false,
                message: 'Please provide current and new password',
            });
            return;
        }

        if (newPassword.length < 8) {
            res.status(400).json({
                success: false,
                message: 'New password must be at least 8 characters',
            });
            return;
        }

        // Get user with password
        const user = await User.findById(req.user?._id).select('+password');

        if (!user) {
            res.status(404).json({
                success: false,
                message: 'User not found',
            });
            return;
        }

        // Verify current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            res.status(401).json({
                success: false,
                message: 'Current password is incorrect',
            });
            return;
        }

        // Update password (will be hashed by pre-save hook)
        user.password = newPassword;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password changed successfully',
        });
    } catch (error) {
        next(error);
    }
};

export default {
    signup,
    login,
    verifyEmail,
    getCurrentUser,
    forgotPassword,
    resetPassword,
    logout,
    updateProfile,
    changePassword,
};
