/**
 * Theme Store - Zustand store for theme management
 * 
 * Manages light/dark mode with system preference detection
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// =====================================
// STATE INTERFACE
// =====================================

type Theme = 'light' | 'dark' | 'system';

interface ThemeState {
    theme: Theme;
    resolvedTheme: 'light' | 'dark';

    // Actions
    setTheme: (theme: Theme) => void;
    toggleTheme: () => void;
    initializeTheme: () => void;
}

// =====================================
// HELPERS
// =====================================

function getSystemTheme(): 'light' | 'dark' {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: 'light' | 'dark') {
    const root = document.documentElement;
    if (theme === 'dark') {
        root.classList.add('dark');
    } else {
        root.classList.remove('dark');
    }
}

function resolveTheme(theme: Theme): 'light' | 'dark' {
    if (theme === 'system') {
        return getSystemTheme();
    }
    return theme;
}

// =====================================
// STORE IMPLEMENTATION
// =====================================

export const useThemeStore = create<ThemeState>()(
    persist(
        (set, get) => ({
            theme: 'system',
            resolvedTheme: 'light',

            setTheme: (theme) => {
                const resolved = resolveTheme(theme);
                applyTheme(resolved);
                set({ theme, resolvedTheme: resolved });
            },

            toggleTheme: () => {
                const currentTheme = get().theme;
                let newTheme: Theme;

                if (currentTheme === 'system') {
                    newTheme = getSystemTheme() === 'dark' ? 'light' : 'dark';
                } else {
                    newTheme = currentTheme === 'dark' ? 'light' : 'dark';
                }

                const resolved = resolveTheme(newTheme);
                applyTheme(resolved);
                set({ theme: newTheme, resolvedTheme: resolved });
            },

            initializeTheme: () => {
                const theme = get().theme;
                const resolved = resolveTheme(theme);
                applyTheme(resolved);
                set({ resolvedTheme: resolved });
            },
        }),
        {
            name: 'dayflow-theme',
            onRehydrateStorage: () => (state) => {
                if (state) {
                    const resolved = resolveTheme(state.theme);
                    state.resolvedTheme = resolved;
                    applyTheme(resolved);
                }
            },
        }
    )
);

// Listen for system theme changes
if (typeof window !== 'undefined') {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        const state = useThemeStore.getState();
        if (state.theme === 'system') {
            const resolved = e.matches ? 'dark' : 'light';
            applyTheme(resolved);
            useThemeStore.setState({ resolvedTheme: resolved });
        }
    });
}

// =====================================
// SELECTORS
// =====================================

export const selectTheme = (state: ThemeState) => state.theme;
export const selectResolvedTheme = (state: ThemeState) => state.resolvedTheme;
export const selectIsDark = (state: ThemeState) => state.resolvedTheme === 'dark';

export default useThemeStore;
