'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { useState } from 'react';

function ThemedToaster() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: isDark ? '#1e1e2e' : '#ffffff',
          color: isDark ? '#e2e4f0' : '#111827',
          border: `1px solid ${isDark ? '#313244' : '#d5d7e8'}`,
          borderRadius: '10px',
          fontSize: '14px',
          boxShadow: isDark ? '0 4px 24px rgba(0,0,0,0.4)' : '0 4px 24px rgba(0,0,0,0.1)',
        },
        success: { iconTheme: { primary: isDark ? '#4ade80' : '#16a34a', secondary: isDark ? '#1e1e2e' : '#ffffff' } },
        error:   { iconTheme: { primary: isDark ? '#f87171' : '#dc2626', secondary: isDark ? '#1e1e2e' : '#ffffff' } },
      }}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { staleTime: 1000 * 30, retry: 1 },
      mutations: { retry: 0 },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          {children}
          <ThemedToaster />
        </AuthProvider>
      </ThemeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
