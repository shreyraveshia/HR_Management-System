/**
 * ErrorState Component
 * 
 * Reusable error display component for React Query errors
 * Shows user-friendly error messages with retry functionality
 */

import { motion } from 'framer-motion';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ErrorStateProps {
    error?: Error | { message?: string } | null;
    message?: string;
    onRetry?: () => void;
    showHomeButton?: boolean;
    className?: string;
}

export default function ErrorState({
    error,
    message,
    onRetry,
    showHomeButton = false,
    className = '',
}: ErrorStateProps) {
    const navigate = useNavigate();

    // Extract error message
    const errorMessage = message ||
        (error && typeof error === 'object' && 'message' in error ? error.message : null) ||
        'Something went wrong. Please try again.';

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex flex-col items-center justify-center p-8 ${className}`}
        >
            <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                className="w-16 h-16 mb-4 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center"
            >
                <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </motion.div>

            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                Error Loading Data
            </h3>

            <p className="text-sm text-neutral-600 dark:text-neutral-400 text-center max-w-md mb-6">
                {errorMessage}
            </p>

            <div className="flex gap-3">
                {onRetry && (
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={onRetry}
                        className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors"
                    >
                        <RefreshCw className="w-4 h-4" />
                        Try Again
                    </motion.button>
                )}

                {showHomeButton && (
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 px-4 py-2 border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-lg font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                        <Home className="w-4 h-4" />
                        Go Home
                    </motion.button>
                )}
            </div>
        </motion.div>
    );
}

/**
 * Inline ErrorState for smaller contexts
 */
export function InlineErrorState({
    error,
    message,
    onRetry
}: Pick<ErrorStateProps, 'error' | 'message' | 'onRetry'>) {
    const errorMessage = message ||
        (error && typeof error === 'object' && 'message' in error ? error.message : null) ||
        'Failed to load data';

    return (
        <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg">
            <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
                <p className="text-sm text-red-600 dark:text-red-400">
                    {errorMessage}
                </p>
            </div>
            {onRetry && (
                <button
                    onClick={onRetry}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 rounded-md transition-colors"
                >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                </button>
            )}
        </div>
    );
}
