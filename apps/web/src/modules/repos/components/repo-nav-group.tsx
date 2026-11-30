'use client';

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  Skeleton,
} from '@tomato/ui';
import { FolderGit2Icon } from 'lucide-react';
import Link from 'next/link';
import { DEFAULT_ANALYSIS_SCHEMA } from '@/shared/lib/analysis-schema.constants';
import { isNavItemActive } from '@/shared/lib/navigation';
import { useRepoOptions } from '../hooks/use-repos';
import { repoSchemaHref } from '../repo-schema-href';

const SKELETON_COUNT = 3;

interface RepoNavGroupProps {
  pathname: string;
  onNavigate?: () => void;
}

/** Hidden when collapsed to icons: one icon per repo tells them apart only by tooltip */
export function RepoNavGroup({ pathname, onNavigate }: RepoNavGroupProps) {
  const { data, isPending } = useRepoOptions();

  if (!isPending && !data?.items.length) return null;

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Repositories</SidebarGroupLabel>
      <SidebarGroupContent className="max-h-64 overflow-y-auto">
        <SidebarMenu>
          {isPending
            ? Array.from({ length: SKELETON_COUNT }, (_, index) => (
                <SidebarMenuItem key={index}>
                  <Skeleton className="h-8 w-full" />
                </SidebarMenuItem>
              ))
            : data?.items.map(({ id, name, slug }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton asChild isActive={isNavItemActive(`/repos/${slug}`, pathname)} tooltip={name}>
                    <Link href={repoSchemaHref(slug, DEFAULT_ANALYSIS_SCHEMA)} onClick={onNavigate}>
                      <FolderGit2Icon />
                      <span>{name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
