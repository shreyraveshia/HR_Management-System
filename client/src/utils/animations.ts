/**
 * Animation Utilities
 * Reusable Framer Motion variants and animation helpers
 */

import type { Variants } from 'framer-motion';

// Page transition variants
export const pageVariants: Variants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
};

export const pageTransition = {
    type: 'tween',
    duration: 0.3,
    ease: 'easeOut',
};

// Fade variants
export const fadeVariants: Variants = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
};

// Scale variants
export const scaleVariants: Variants = {
    initial: { opacity: 0, scale: 0.9 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.9 },
};

// Slide variants
export const slideUpVariants: Variants = {
    initial: { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 30 },
};

export const slideDownVariants: Variants = {
    initial: { opacity: 0, y: -30 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -30 },
};

export const slideLeftVariants: Variants = {
    initial: { opacity: 0, x: 30 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 30 },
};

export const slideRightVariants: Variants = {
    initial: { opacity: 0, x: -30 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -30 },
};

// Container with stagger children
export const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1,
            delayChildren: 0.05,
        },
    },
};

export const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
};

// Card hover effect
export const cardHoverVariants: Variants = {
    initial: { scale: 1, y: 0 },
    hover: { scale: 1.02, y: -4 },
    tap: { scale: 0.98 },
};

// Button press effect
export const buttonVariants: Variants = {
    initial: { scale: 1 },
    hover: { scale: 1.02 },
    tap: { scale: 0.95 },
};

// Pop in animation
export const popInVariants: Variants = {
    initial: { opacity: 0, scale: 0.5 },
    animate: {
        opacity: 1,
        scale: 1,
        transition: {
            type: 'spring',
            stiffness: 300,
            damping: 20,
        },
    },
    exit: { opacity: 0, scale: 0.5 },
};

// List item with stagger
export const listVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            when: 'beforeChildren',
            staggerChildren: 0.05,
        },
    },
};

export const listItemVariants: Variants = {
    hidden: { opacity: 0, x: -20 },
    visible: {
        opacity: 1,
        x: 0,
        transition: {
            type: 'spring',
            stiffness: 300,
            damping: 25,
        },
    },
};

// Modal/Dialog variants
export const modalOverlayVariants: Variants = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
};

export const modalContentVariants: Variants = {
    initial: { opacity: 0, scale: 0.9, y: 20 },
    animate: {
        opacity: 1,
        scale: 1,
        y: 0,
        transition: {
            type: 'spring',
            stiffness: 300,
            damping: 25,
        },
    },
    exit: { opacity: 0, scale: 0.9, y: 20 },
};

// Notification toast variants
export const toastVariants: Variants = {
    initial: { opacity: 0, y: -50, scale: 0.9 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -50, scale: 0.9 },
};

// Sidebar variants
export const sidebarVariants: Variants = {
    open: {
        x: 0,
        transition: { type: 'spring', stiffness: 300, damping: 30 },
    },
    closed: {
        x: '-100%',
        transition: { type: 'spring', stiffness: 300, damping: 30 },
    },
};

// Dropdown variants
export const dropdownVariants: Variants = {
    initial: { opacity: 0, y: -10, scale: 0.95 },
    animate: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
            duration: 0.2,
            ease: 'easeOut',
        },
    },
    exit: {
        opacity: 0,
        y: -10,
        scale: 0.95,
        transition: {
            duration: 0.15,
        },
    },
};

// Progress animation
export const progressVariants: Variants = {
    initial: { width: 0 },
    animate: (custom: number) => ({
        width: `${custom}%`,
        transition: { duration: 0.8, ease: 'easeOut' },
    }),
};

// Pulse animation for notifications
export const pulseVariants: Variants = {
    initial: { scale: 1 },
    animate: {
        scale: [1, 1.1, 1],
        transition: {
            duration: 0.5,
            repeat: Infinity,
            repeatDelay: 2,
        },
    },
};

// Shake animation for errors
export const shakeVariants: Variants = {
    initial: { x: 0 },
    animate: {
        x: [-10, 10, -10, 10, 0],
        transition: { duration: 0.5 },
    },
};

// Confetti celebration helper
export const celebrateSuccess = async () => {
    try {
        const confetti = await import('canvas-confetti');
        confetti.default({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#6366f1', '#8b5cf6', '#10b981', '#f59e0b'],
        });
    } catch {
        // canvas-confetti not available, skip animation
        console.log('Confetti animation not available');
    }
};
