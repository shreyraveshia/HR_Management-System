/**
 * Forgot Password Page
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Loader2, ArrowLeft, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '@/services/api';

const forgotPasswordSchema = z.object({
    email: z.string().email('Invalid email address'),
});

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPassword() {
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ForgotPasswordForm>({
        resolver: zodResolver(forgotPasswordSchema),
    });

    const onSubmit = async (data: ForgotPasswordForm) => {
        setIsLoading(true);
        try {
            await api.post('/auth/forgot-password', data);
            setIsSuccess(true);
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setIsLoading(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen flex items-center justify-center p-8 bg-neutral-50 dark:bg-neutral-950">
                <div className="w-full max-w-md text-center animate-fadeIn">
                    <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-success-100 dark:bg-success-900/30 flex items-center justify-center">
                        <CheckCircle className="w-8 h-8 text-success-500" />
                    </div>
                    <h1 className="text-2xl font-bold mb-2">Check Your Email</h1>
                    <p className="text-neutral-600 dark:text-neutral-400 mb-6">
                        We've sent a password reset link to your email address.
                        Click the link to reset your password.
                    </p>
                    <Link to="/signin" className="btn-primary btn-lg">
                        Back to Sign In
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-8 bg-neutral-50 dark:bg-neutral-950">
            <div className="w-full max-w-md animate-fadeIn">
                <Link
                    to="/signin"
                    className="inline-flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white mb-8"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to sign in
                </Link>

                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold mb-2">Forgot Password?</h1>
                    <p className="text-neutral-600 dark:text-neutral-400">
                        Enter your email and we'll send you a reset link
                    </p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div>
                        <label className="input-label">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                            <input
                                type="email"
                                {...register('email')}
                                placeholder="you@example.com"
                                className={`input-field pl-10 ${errors.email ? 'input-error' : ''}`}
                            />
                        </div>
                        {errors.email && (
                            <p className="input-error-text">{errors.email.message}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="btn-primary btn-lg w-full"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Sending...
                            </>
                        ) : (
                            'Send Reset Link'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
