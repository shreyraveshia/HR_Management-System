/**
 * Loading Components
 * Consistent loading states across the application
 */

import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';

// Full page loader with animated logo
export function PageLoader() {
    return (
        <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex items-center justify-center">
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
            >
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shadow-lg shadow-primary-500/25"
                >
                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                </motion.div>
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-neutral-600 dark:text-neutral-400 font-medium"
                >
                    Loading Dayflow...
                </motion.p>
            </motion.div>
        </div>
    );
}

// Inline spinner loader
export function InlineLoader({ text = 'Loading...', className }: { text?: string; className?: string }) {
    return (
        <div className={cn('flex items-center gap-2 text-neutral-500 dark:text-neutral-400', className)}>
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-4 h-4 border-2 border-primary-500/30 border-t-primary-500 rounded-full"
            />
            <span className="text-sm">{text}</span>
        </div>
    );
}

// Card skeleton with shimmer
export function CardSkeleton({ className }: { className?: string }) {
    return (
        <div className={cn('p-6 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800', className)}>
            <div className="animate-pulse space-y-4">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-neutral-200 dark:bg-neutral-700 rounded-xl relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/10 to-transparent animate-shimmer" />
                    </div>
                    <div className="flex-1">
                        <div className="h-4 bg-neutral-200 dark:bg-neutral-700 rounded w-1/2 mb-2 relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/10 to-transparent animate-shimmer" />
                        </div>
                        <div className="h-3 bg-neutral-200 dark:bg-neutral-700 rounded w-3/4 relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/10 to-transparent animate-shimmer" />
                        </div>
                    </div>
                </div>
                <div className="space-y-2">
                    <div className="h-3 bg-neutral-200 dark:bg-neutral-700 rounded relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/10 to-transparent animate-shimmer" />
                    </div>
                    <div className="h-3 bg-neutral-200 dark:bg-neutral-700 rounded w-5/6 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/10 to-transparent animate-shimmer" />
                    </div>
                </div>
            </div>
        </div>
    );
}

// Table row skeleton
export function TableRowSkeleton({ columns = 5 }: { columns?: number }) {
    return (
        <tr className="animate-pulse">
            {Array.from({ length: columns }).map((_, i) => (
                <td key={i} className="px-4 py-3">
                    <div className="h-4 bg-neutral-200 dark:bg-neutral-700 rounded relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/10 to-transparent animate-shimmer" />
                    </div>
                </td>
            ))}
        </tr>
    );
}

// Stats card skeleton
export function StatsCardSkeleton() {
    return (
        <div className="p-5 bg-gradient-to-br from-neutral-200 to-neutral-300 dark:from-neutral-800 dark:to-neutral-900 rounded-2xl animate-pulse">
            <div className="flex items-start justify-between">
                <div className="space-y-2">
                    <div className="h-3 w-20 bg-neutral-300 dark:bg-neutral-700 rounded" />
                    <div className="h-8 w-24 bg-neutral-300 dark:bg-neutral-700 rounded" />
                    <div className="h-3 w-16 bg-neutral-300 dark:bg-neutral-700 rounded" />
                </div>
                <div className="w-10 h-10 bg-neutral-300 dark:bg-neutral-700 rounded-xl" />
            </div>
        </div>
    );
}

// Button loading state
export function ButtonLoader({ className }: { className?: string }) {
    return (
        <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className={cn('w-5 h-5 border-2 border-white/30 border-t-white rounded-full', className)}
        />
    );
}
