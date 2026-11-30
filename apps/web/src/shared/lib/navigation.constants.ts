import { Permission } from '@tomato/constants';
import {
  ActivityIcon,
  ChartColumnIcon,
  ClockIcon,
  DatabaseIcon,
  FileTextIcon,
  FolderIcon,
  GitBranchIcon,
  HistoryIcon,
  ListChecksIcon,
  type LucideIcon,
  UserIcon,
  UsersIcon,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission: Permission;
  /** Sub pages have their own menu item, e.g. `/repos/<slug>` */
  isExact?: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Sources',
    items: [
      { href: '/repos', label: 'Repositories', icon: FolderIcon, permission: Permission.REPO_VIEW, isExact: true },
      { href: '/databases', label: 'Databases', icon: DatabaseIcon, permission: Permission.MANAGER_DATABASE },
      { href: '/log-sources', label: 'Log sources', icon: FileTextIcon, permission: Permission.MANAGER_LOG_SOURCE },
    ],
  },
  {
    title: 'Analysis',
    items: [
      { href: '/rules', label: 'Rules', icon: ListChecksIcon, permission: Permission.MANAGER_RULE },
      { href: '/conditions', label: 'Conditions', icon: GitBranchIcon, permission: Permission.MANAGER_CONDITION },
      { href: '/metrics', label: 'Metrics', icon: ActivityIcon, permission: Permission.MANAGER_METRIC },
      { href: '/charts', label: 'Chart', icon: ChartColumnIcon, permission: Permission.MANAGER_METRIC },
    ],
  },
  {
    title: 'Automation',
    items: [
      { href: '/jobs', label: 'Jobs', icon: ClockIcon, permission: Permission.MANAGER_JOB },
      { href: '/job-histories', label: 'Job history', icon: HistoryIcon, permission: Permission.MANAGER_JOB },
    ],
  },
  {
    title: 'Access',
    items: [
      { href: '/users', label: 'Users', icon: UserIcon, permission: Permission.MANAGER_USER },
      { href: '/groups', label: 'Groups', icon: UsersIcon, permission: Permission.MANAGER_USER },
    ],
  },
];

export const NAV_ITEMS = NAV_SECTIONS.flatMap(({ items }) => items);
