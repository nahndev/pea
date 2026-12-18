import { Permission } from '@tomato/constants';
import {
  ActivityIcon,
  BookTextIcon,
  ChartColumnIcon,
  ClockIcon,
  FileTextIcon,
  FolderIcon,
  GitBranchIcon,
  ListChecksIcon,
  ListTodoIcon,
  NetworkIcon,
  TicketIcon,
  type LucideIcon,
  PlugIcon,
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
  /** Sub-menu, shown under the item */
  children?: NavItem[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Personal',
    items: [{ href: '/todos', label: 'Todos', icon: ListTodoIcon, permission: Permission.MANAGER_TODO }],
  },
  {
    title: 'Sources',
    items: [
      { href: '/repos', label: 'Repositories', icon: FolderIcon, permission: Permission.REPO_VIEW, isExact: true },
      { href: '/resources', label: 'Resources', icon: FileTextIcon, permission: Permission.MANAGER_RESOURCE },
    ],
  },
  {
    title: 'Analysis',
    items: [
      { href: '/rules', label: 'Rules', icon: ListChecksIcon, permission: Permission.MANAGER_RULE },
      { href: '/conditions', label: 'Conditions', icon: GitBranchIcon, permission: Permission.MANAGER_CONDITION },
      { href: '/metrics', label: 'Metrics', icon: ActivityIcon, permission: Permission.MANAGER_METRIC },
      { href: '/charts', label: 'Chart', icon: ChartColumnIcon, permission: Permission.MANAGER_METRIC },
      { href: '/identities', label: 'Identities', icon: BookTextIcon, permission: Permission.MANAGER_IDENTITY },
    ],
  },
  {
    title: 'Automation',
    items: [{ href: '/jobs', label: 'Jobs', icon: ClockIcon, permission: Permission.MANAGER_JOB }],
  },
  {
    title: 'Integrations',
    items: [
      {
        href: '/platforms',
        label: 'Third-party platform',
        icon: PlugIcon,
        permission: Permission.MANAGER_PLATFORM,
        children: [{ href: '/platforms/jira', label: 'Jira', icon: TicketIcon, permission: Permission.MANAGER_PLATFORM }],
      },
    ],
  },
  {
    title: 'System',
    items: [{ href: '/network', label: 'Network', icon: NetworkIcon, permission: Permission.MANAGER_NETWORK }],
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
