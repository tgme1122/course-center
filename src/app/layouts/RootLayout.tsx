import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from '../../lib/queryClient';
import { useAuthStore } from '../../stores/authStore';

import { ThemeProvider } from 'next-themes';

export function RootLayout() {
  const initAuth = useAuthStore((state) => state.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
          <Outlet />
          <Toaster position="top-right" richColors />
        </div>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
