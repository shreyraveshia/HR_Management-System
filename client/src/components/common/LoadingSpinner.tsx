/**
 * Loading Spinner Component
 */

import { cn } from '@/utils/cn';

interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
    label?: string;
}

const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-10 h-10 border-3',
    xl: 'w-16 h-16 border-4',
};

export default function LoadingSpinner({
    size = 'md',
    className,
    label,
}: LoadingSpinnerProps) {
    return (
        <div className="flex flex-col items-center justify-center gap-3">
            <div
                className={cn(
                    'rounded-full border-primary-200 border-t-primary-600 animate-spin',
                    sizeClasses[size],
                    className
                )}
                role="status"
                aria-label={label || 'Loading'}
            />
            {label && (
                <span className="text-sm text-neutral-500 dark:text-neutral-400">
                    {label}
                </span>
            )}
        </div>
    );
}
