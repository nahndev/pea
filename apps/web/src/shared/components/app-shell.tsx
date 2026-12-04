"use client";

import { SidebarInset, SidebarProvider, SidebarTrigger } from "@tomato/ui";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LOGIN_PATH } from "../lib/login";
import { AppSidebar } from "./app-sidebar";

interface AppShellProps {
  /** Sidebar expanded on the first render, from its cookie */
  isSidebarOpen: boolean;
  children: ReactNode;
}

export function AppShell({ isSidebarOpen, children }: AppShellProps) {
  if (usePathname() === LOGIN_PATH)
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:px-10">
        {children}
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
        {/* `[data-wide]`: 10% wider than `max-w-6xl` */}
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 has-[[data-wide]]:max-w-[79.2rem] md:px-10 lg:has-[[data-full-height]]:min-h-0 lg:has-[[data-full-height]]:flex-1 lg:has-[[data-full-height]]:pb-4">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
