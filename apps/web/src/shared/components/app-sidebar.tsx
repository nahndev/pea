'use client';

import { Permission } from '@tomato/constants';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from '@tomato/ui';
import { LayoutDashboardIcon, MoonIcon, SunIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType } from 'react';
import { hasPermission, useCurrentUser, UserMenu } from '@/modules/auth';
import { useActiveJobCount } from '@/modules/jobs';
import { RepoNavGroup } from '@/modules/repos';
import { useDarkMode } from '../hooks/use-dark-mode';
import { isNavItemActive } from '../lib/navigation';
import { NAV_SECTIONS } from '../lib/navigation.constants';

function ActiveJobsBadge() {
  const count = useActiveJobCount();
  return count ? <SidebarMenuBadge>{count}</SidebarMenuBadge> : null;
}

const NAV_BADGES: Record<string, ComponentType> = { '/jobs': ActiveJobsBadge };

function PeaLogo() {
  return (
    <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
        <circle cx="8" cy="12" r="3" />
        <circle cx="16" cy="12" r="3" />
      </svg>
    </span>
  );
}

function DarkModeItem() {
  const { isDark, toggle } = useDarkMode();
  const label = isDark ? 'Light mode' : 'Dark mode';

  return (
    <SidebarMenuItem>
      <SidebarMenuButton onClick={toggle} tooltip={label}>
        {isDark ? <SunIcon /> : <MoonIcon />}
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const { data: user } = useCurrentUser();
  const { isMobile, setOpenMobile } = useSidebar();
  const closeMobile = () => isMobile && setOpenMobile(false);
  const sections = NAV_SECTIONS.map((section) => ({ ...section, items: section.items.filter(({ permission }) => hasPermission(user, permission)) })).filter(
    ({ items }) => items.length > 0,
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex-row items-center justify-between px-4 pt-4 group-data-[collapsible=icon]:px-2">
        <Link href="/" className="flex items-center gap-2.5 rounded-md focus-ring group-data-[collapsible=icon]:hidden">
          <PeaLogo />
          <span className="text-base font-bold tracking-tight">Pea</span>
        </Link>
        <SidebarTrigger className="hidden md:inline-flex" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === '/'} tooltip="Dashboard">
                  <Link href="/" onClick={closeMobile}>
                    <LayoutDashboardIcon />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {hasPermission(user, Permission.REPO_VIEW) ? <RepoNavGroup pathname={pathname} onNavigate={closeMobile} /> : null}
        {sections.map(({ title, items }) => (
          <SidebarGroup key={title}>
            <SidebarGroupLabel>{title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map(({ href, label, icon: Icon, isExact, children }) => {
                  const Badge = NAV_BADGES[href];
                  const subItems = children?.filter(({ permission }) => hasPermission(user, permission)) ?? [];
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton asChild isActive={isNavItemActive(href, pathname, isExact)} tooltip={label}>
                        <Link href={href} onClick={closeMobile}>
                          <Icon />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {Badge ? <Badge /> : null}
                      {subItems.length > 0 ? (
                        <SidebarMenuSub>
                          {subItems.map(({ href: subHref, label: subLabel, icon: SubIcon }) => (
                            <SidebarMenuSubItem key={subHref}>
                              <SidebarMenuSubButton asChild isActive={isNavItemActive(subHref, pathname)}>
                                <Link href={subHref} onClick={closeMobile}>
                                  <SubIcon />
                                  <span>{subLabel}</span>
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      ) : null}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarSeparator />
      <SidebarFooter className="pb-4">
        <SidebarMenu>
          <DarkModeItem />
        </SidebarMenu>
        <UserMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
