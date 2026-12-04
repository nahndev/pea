"use client";

import { SidebarInset, SidebarProvider, SidebarTrigger } from "@tomato/ui";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LOGIN_PATH } from "../lib/login";
import { AppSidebar } from "./app-sidebar";
import { PageContainer } from "./page-container";

interface AppShellProps {
  /** Sidebar expanded on the first render, from its cookie */
  isSidebarOpen: boolean;
  children: ReactNode;
}

export function AppShell({ isSidebarOpen, children }: AppShellProps) {
  if (usePathname() === LOGIN_PATH)
    return (
      <main>
        <PageContainer>{children}</PageContainer>
      </main>
    );

  return (
    <SidebarProvider defaultOpen={isSidebarOpen}>
      <AppSidebar />
      {/* A page holding `[data-full-height]` fills the screen on `lg`, and only its own areas scroll */}
      <SidebarInset className="lg:has-[[data-full-height]]:h-svh lg:has-[[data-full-height]]:overflow-hidden">
        <header className="flex h-12 items-center gap-2 border-b bg-card px-4 md:hidden">
          <SidebarTrigger />
          <span className="text-sm font-semibold">Pea</span>
        </header>
        <PageContainer>{children}</PageContainer>
      </SidebarInset>
    </SidebarProvider>
  );
}
