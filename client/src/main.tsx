/**
 * Dayflow HRMS - Main Application Entry
 */

import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { BrowserRouter } from 'react-router-dom';

import App from './App';
import { ErrorBoundary } from './components/common';
import { useThemeStore } from './store/themeStore';
import './styles/globals.css';

/**
 * React Query Client Configuration
 * 
 * Configured for optimal data persistence and caching:
 * - staleTime: 5 minutes - Data stays fresh without refetching
 * - gcTime: 10 minutes - Keeps unused data in cache (garbage collection time)
 * - refetchOnWindowFocus: true - Ensures data is current when user returns
 * - refetchOnReconnect: true - Refetches after network reconnection
 * - retry: 1 - Retries failed requests once
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // Data is fresh for 5 minutes
      gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes (formerly cacheTime)
      refetchOnWindowFocus: true, // Refetch when user returns to tab
      refetchOnReconnect: true, // Refetch when internet reconnects
      retry: 1, // Retry failed requests once
      retryDelay: 1000, // Wait 1 second before retry
    },
    mutations: {
      retry: 0, // Don't retry mutations by default
    },
  },
});

// Theme initialization wrapper
function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { resolvedTheme, initializeTheme } = useThemeStore();

  useEffect(() => {
    // Initialize theme on app load
    initializeTheme();
  }, [initializeTheme]);

  useEffect(() => {
    // Apply theme class to document
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(resolvedTheme);

    // Update meta theme-color
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', resolvedTheme === 'dark' ? '#4f46e5' : '#6366f1');
    }
  }, [resolvedTheme]);

  return <>{children}</>;
}

// Get root element
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

// Create root and render
createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </BrowserRouter>
        {/* React Query DevTools - only shows in development */}
        <ReactQueryDevtools initialIsOpen={false} position="bottom-right" />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>
);
