/**
 * EmptyState Component
 * 
 * Reusable empty state component for displaying contextual messages
 * when no data is available, with optional call-to-action
 */

import { motion } from 'framer-motion';
import { type LucideIcon, FileQuestion } from 'lucide-react';
import { cn } from '@/utils/cn';

interface EmptyStateProps {
    icon?: LucideIcon;
    title?: string;
    description?: string;
    action?: () => void;
    actionLabel?: string;
    className?: string;
}

export default function EmptyState({
    icon: Icon = FileQuestion,
    title = 'No data found',
    description = 'There is no data to display at the moment.',
    action,
    actionLabel = 'Take Action',
    className,
}: EmptyStateProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
                'flex flex-col items-center justify-center py-16 px-4',
                className
            )}
        >
            <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                className="w-20 h-20 mb-6 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center"
            >
                <Icon className="w-10 h-10 text-neutral-400 dark:text-neutral-500" />
            </motion.div>

            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                {title}
            </h3>

            <p className="text-sm text-neutral-600 dark:text-neutral-400 text-center max-w-sm mb-6">
                {description}
            </p>

            {action && (
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={action}
                    className="px-5 py-2.5 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors shadow-lg shadow-primary-500/25"
                >
                    {actionLabel}
                </motion.button>
            )}
        </motion.div>
    );
}

/**
 * Inline EmptyState for smaller contexts
 */
export function InlineEmptyState({
    icon: Icon = FileQuestion,
    message = 'No data available',
    className,
}: {
    icon?: LucideIcon;
    message?: string;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex items-center justify-center gap-3 py-8 px-4 text-neutral-500 dark:text-neutral-400',
                className
            )}
        >
            <Icon className="w-5 h-5" />
            <p className="text-sm">{message}</p>
        </div>
    );
}
