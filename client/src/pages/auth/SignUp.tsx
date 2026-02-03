/**
 * Sign Up Page
 * 
 * Modern, animated sign-up page with password strength indicator
 */

import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail,
    Lock,
    UserPlus,
    Eye,
    EyeOff,
    Briefcase,
    IdCard,
    Users,
    CheckCircle,
    X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { authService } from '@/services/authService';

// =====================================
// VALIDATION SCHEMA
// =====================================

const signUpSchema = z.object({
    employeeId: z
        .string()
        .min(1, 'Employee ID is required')
        .regex(/^EMP\d{3,}$/, 'Format: EMP followed by 3+ digits (e.g., EMP001)'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    role: z.enum(['employee', 'hr'], {
        required_error: 'Please select a role',
    }),
    acceptTerms: z.boolean().refine((val) => val === true, {
        message: 'You must accept the terms and conditions',
    }),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
});

type SignUpFormData = z.infer<typeof signUpSchema>;

// =====================================
// PASSWORD STRENGTH HELPERS
// =====================================

interface PasswordStrength {
    score: number;
    label: string;
    color: string;
    bgColor: string;
}

function getPasswordStrength(password: string): PasswordStrength {
    if (!password) {
        return { score: 0, label: '', color: '', bgColor: 'bg-neutral-300' };
    }

    let score = 0;

    // Length check
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;

    // Character type checks
    if (/[a-z]/.test(password)) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^a-zA-Z0-9]/.test(password)) score += 1;

    if (score <= 2) {
        return { score: 1, label: 'Weak', color: 'text-red-400', bgColor: 'bg-red-500' };
    } else if (score <= 4) {
        return { score: 2, label: 'Medium', color: 'text-yellow-400', bgColor: 'bg-yellow-500' };
    } else {
        return { score: 3, label: 'Strong', color: 'text-green-400', bgColor: 'bg-green-500' };
    }
}

// =====================================
// ANIMATION VARIANTS
// =====================================

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.08,
            delayChildren: 0.1,
        },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, ease: 'easeOut' },
    },
};

const modalVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
        opacity: 1,
        scale: 1,
        transition: { type: 'spring', stiffness: 300, damping: 25 },
    },
    exit: { opacity: 0, scale: 0.8 },
};

// =====================================
// COMPONENT
// =====================================

export default function SignUp() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [userEmail, setUserEmail] = useState('');
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<SignUpFormData>({
        resolver: zodResolver(signUpSchema),
        defaultValues: {
            employeeId: '',
            email: '',
            password: '',
            confirmPassword: '',
            role: undefined,
            acceptTerms: false,
        },
    });

    const password = watch('password', '');
    const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);

    const onSubmit = async (data: SignUpFormData) => {
        try {
            setIsLoading(true);
            await authService.signUp({
                email: data.email,
                password: data.password,
                personalDetails: {
                    firstName: data.employeeId, // Temporary - will be updated in profile
                    lastName: '',
                },
            });

            setUserEmail(data.email);
            setShowSuccessModal(true);
            toast.success('Account created successfully!');

            // Redirect to sign in after 3 seconds
            setTimeout(() => {
                navigate('/signin');
            }, 3000);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Sign up failed';
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-4 relative overflow-hidden">
            {/* Animated background blobs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <motion.div
                    className="absolute top-1/3 left-1/4 w-72 md:w-96 h-72 md:h-96 bg-white/10 rounded-full blur-3xl"
                    animate={{
                        x: [0, 80, 0],
                        y: [0, -80, 0],
                        scale: [1, 1.1, 1],
                    }}
                    transition={{
                        duration: 18,
                        repeat: Infinity,
                        ease: 'easeInOut',
                    }}
                />
                <motion.div
                    className="absolute bottom-1/3 right-1/4 w-72 md:w-96 h-72 md:h-96 bg-white/10 rounded-full blur-3xl"
                    animate={{
                        x: [0, -80, 0],
                        y: [0, 80, 0],
                        scale: [1.1, 1, 1.1],
                    }}
                    transition={{
                        duration: 22,
                        repeat: Infinity,
                        ease: 'easeInOut',
                    }}
                />
                <motion.div
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-pink-500/20 rounded-full blur-3xl"
                    animate={{
                        scale: [1, 1.3, 1],
                        opacity: [0.3, 0.5, 0.3],
                    }}
                    transition={{
                        duration: 12,
                        repeat: Infinity,
                        ease: 'easeInOut',
                    }}
                />
            </div>

            {/* Success Modal */}
            <AnimatePresence>
                {showSuccessModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
                    >
                        <motion.div
                            variants={modalVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                                className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
                            >
                                <CheckCircle className="w-10 h-10 text-green-500" />
                            </motion.div>
                            <h2 className="text-2xl font-bold text-neutral-900 mb-2">
                                Account Created!
                            </h2>
                            <p className="text-neutral-600 mb-6">
                                We've sent a verification link to{' '}
                                <span className="font-semibold text-primary-600">{userEmail}</span>
                                . Please check your inbox.
                            </p>
                            <p className="text-sm text-neutral-500">
                                Redirecting to sign in...
                            </p>
                            <button
                                onClick={() => navigate('/signin')}
                                className="mt-4 text-primary-600 font-medium hover:underline"
                            >
                                Go to Sign In now
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Sign Up Card */}
            <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="w-full max-w-lg relative z-10"
            >
                <div className="glass-effect rounded-3xl p-6 md:p-8 shadow-2xl border border-white/20">
                    <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                    >
                        {/* Logo and Title */}
                        <motion.div variants={itemVariants} className="text-center mb-6">
                            <motion.div
                                initial={{ scale: 0, rotate: -180 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                                className="inline-block mb-3"
                            >
                                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-lg">
                                    <Briefcase className="w-8 h-8 text-primary-600" />
                                </div>
                            </motion.div>
                            <h1 className="text-2xl md:text-3xl font-bold text-white mb-1 font-heading">
                                Create Account
                            </h1>
                            <p className="text-white/70 text-sm">Join Dayflow HRMS today</p>
                        </motion.div>

                        {/* Form */}
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            {/* Employee ID & Role Row */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Employee ID Field */}
                                <motion.div variants={itemVariants}>
                                    <label htmlFor="employeeId" className="block text-sm font-medium text-white mb-1.5">
                                        Employee ID
                                    </label>
                                    <div className="relative">
                                        <IdCard className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                                        <input
                                            id="employeeId"
                                            type="text"
                                            placeholder="EMP001"
                                            className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent transition-all text-sm"
                                            {...register('employeeId')}
                                        />
                                    </div>
                                    {errors.employeeId && (
                                        <motion.p
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="text-red-300 text-xs mt-1"
                                        >
                                            {errors.employeeId.message}
                                        </motion.p>
                                    )}
                                </motion.div>

                                {/* Role Field */}
                                <motion.div variants={itemVariants}>
                                    <label htmlFor="role" className="block text-sm font-medium text-white mb-1.5">
                                        Role
                                    </label>
                                    <div className="relative">
                                        <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                                        <select
                                            id="role"
                                            className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent transition-all appearance-none cursor-pointer text-sm"
                                            {...register('role')}
                                        >
                                            <option value="" className="bg-neutral-800">Select role</option>
                                            <option value="employee" className="bg-neutral-800">Employee</option>
                                            <option value="hr" className="bg-neutral-800">HR</option>
                                        </select>
                                    </div>
                                    {errors.role && (
                                        <motion.p
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="text-red-300 text-xs mt-1"
                                        >
                                            {errors.role.message}
                                        </motion.p>
                                    )}
                                </motion.div>
                            </div>

                            {/* Email Field */}
                            <motion.div variants={itemVariants}>
                                <label htmlFor="email" className="block text-sm font-medium text-white mb-1.5">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                                    <input
                                        id="email"
                                        type="email"
                                        placeholder="you@company.com"
                                        className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent transition-all text-sm"
                                        {...register('email')}
                                    />
                                </div>
                                {errors.email && (
                                    <motion.p
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-red-300 text-xs mt-1"
                                    >
                                        {errors.email.message}
                                    </motion.p>
                                )}
                            </motion.div>

                            {/* Password Field */}
                            <motion.div variants={itemVariants}>
                                <label htmlFor="password" className="block text-sm font-medium text-white mb-1.5">
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        className="w-full pl-10 pr-10 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent transition-all text-sm"
                                        {...register('password')}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>

                                {/* Password Strength Indicator */}
                                {password && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="mt-2"
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${(passwordStrength.score / 3) * 100}%` }}
                                                    className={`h-full ${passwordStrength.bgColor} rounded-full`}
                                                    transition={{ duration: 0.3 }}
                                                />
                                            </div>
                                            <span className={`text-xs font-medium ${passwordStrength.color}`}>
                                                {passwordStrength.label}
                                            </span>
                                        </div>
                                    </motion.div>
                                )}

                                {errors.password && (
                                    <motion.p
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-red-300 text-xs mt-1"
                                    >
                                        {errors.password.message}
                                    </motion.p>
                                )}
                            </motion.div>

                            {/* Confirm Password Field */}
                            <motion.div variants={itemVariants}>
                                <label htmlFor="confirmPassword" className="block text-sm font-medium text-white mb-1.5">
                                    Confirm Password
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                                    <input
                                        id="confirmPassword"
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        className="w-full pl-10 pr-10 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent transition-all text-sm"
                                        {...register('confirmPassword')}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors"
                                    >
                                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                                {errors.confirmPassword && (
                                    <motion.p
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-red-300 text-xs mt-1"
                                    >
                                        {errors.confirmPassword.message}
                                    </motion.p>
                                )}
                            </motion.div>

                            {/* Terms & Conditions */}
                            <motion.div variants={itemVariants}>
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="mt-0.5 w-4 h-4 rounded border-white/30 bg-white/10 text-primary-500 focus:ring-white/30 focus:ring-offset-0"
                                        {...register('acceptTerms')}
                                    />
                                    <span className="text-sm text-white/80">
                                        I agree to the{' '}
                                        <Link to="/terms" className="text-white underline underline-offset-2">
                                            Terms of Service
                                        </Link>{' '}
                                        and{' '}
                                        <Link to="/privacy" className="text-white underline underline-offset-2">
                                            Privacy Policy
                                        </Link>
                                    </span>
                                </label>
                                {errors.acceptTerms && (
                                    <motion.p
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-red-300 text-xs mt-1"
                                    >
                                        {errors.acceptTerms.message}
                                    </motion.p>
                                )}
                            </motion.div>

                            {/* Submit Button */}
                            <motion.div variants={itemVariants}>
                                <motion.button
                                    type="submit"
                                    disabled={isLoading}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    className="w-full bg-white text-primary-600 font-semibold py-3.5 rounded-xl transition-all duration-200 hover:bg-white/95 hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {isLoading ? (
                                        <>
                                            <svg
                                                className="animate-spin h-5 w-5 text-primary-600"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                            >
                                                <circle
                                                    className="opacity-25"
                                                    cx="12"
                                                    cy="12"
                                                    r="10"
                                                    stroke="currentColor"
                                                    strokeWidth="4"
                                                />
                                                <path
                                                    className="opacity-75"
                                                    fill="currentColor"
                                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                                />
                                            </svg>
                                            <span>Creating account...</span>
                                        </>
                                    ) : (
                                        <>
                                            <UserPlus className="w-5 h-5" />
                                            <span>Create Account</span>
                                        </>
                                    )}
                                </motion.button>
                            </motion.div>
                        </form>

                        {/* Divider */}
                        <motion.div variants={itemVariants} className="my-5 flex items-center gap-4">
                            <div className="flex-1 h-px bg-white/20" />
                            <span className="text-white/50 text-sm">or</span>
                            <div className="flex-1 h-px bg-white/20" />
                        </motion.div>

                        {/* Sign In Link */}
                        <motion.div variants={itemVariants} className="text-center">
                            <p className="text-white/70 text-sm">
                                Already have an account?{' '}
                                <Link
                                    to="/signin"
                                    className="text-white font-semibold hover:underline underline-offset-2"
                                >
                                    Sign in
                                </Link>
                            </p>
                        </motion.div>
                    </motion.div>
                </div>

                {/* Footer */}
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="text-center text-white/50 text-xs mt-4"
                >
                    © {new Date().getFullYear()} Dayflow HRMS. All rights reserved.
                </motion.p>
            </motion.div>
        </div>
    );
}
