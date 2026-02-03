/**
 * Theme Toggle Component
 * Animated dark/light mode toggle button
 */

import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/store/themeStore';
import { cn } from '@/utils/cn';

export default function ThemeToggle({ className }: { className?: string }) {
    const { resolvedTheme, toggleTheme } = useThemeStore();
    const isDark = resolvedTheme === 'dark';

    return (
        <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={toggleTheme}
            className={cn(
                'relative p-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors',
                className
            )}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
            <motion.div
                initial={false}
                animate={{ rotate: isDark ? 180 : 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 10 }}
            >
                {isDark ? (
                    <Sun className="w-5 h-5 text-amber-400" />
                ) : (
                    <Moon className="w-5 h-5 text-neutral-600" />
                )}
            </motion.div>
        </motion.button>
    );
}
