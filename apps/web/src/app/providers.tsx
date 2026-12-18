'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@tomato/ui';
import { useState, type ReactNode } from 'react';
import { useDarkMode } from '@/shared/hooks/use-dark-mode';
import { createQueryClient } from '@/shared/lib/query-client';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  const { isDark } = useDarkMode();

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster theme={isDark ? 'dark' : 'light'} position="bottom-right" />
    </QueryClientProvider>
  );
}
