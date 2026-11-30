'use client';

import { SidebarInset, SidebarProvider, SidebarTrigger } from '@tomato/ui';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { LOGIN_PATH } from '../lib/login';
import { AppSidebar } from './app-sidebar';

interface AppShellProps {
  /** Sidebar expanded on the first render, from its cookie */
  isSidebarOpen: boolean;
  children: ReactNode;
}

const CONTENT_CLASS = 'mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:px-10';

export function AppShell({ isSidebarOpen, children }: AppShellProps) {
  if (usePathname() === LOGIN_PATH) return <main className={CONTENT_CLASS}>{children}</main>;

  return (
    <SidebarProvider defaultOpen={isSidebarOpen}>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-12 items-center gap-2 border-b bg-card px-4 md:hidden">
          <SidebarTrigger />
          <span className="text-sm font-semibold">Pea</span>
        </header>
        <div className={CONTENT_CLASS}>{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
