import { Permission } from '@tomato/constants';
import type { ReactNode } from 'react';
import { ForbiddenState, RequirePermission } from '@/modules/auth';

export default function LogSourcesLayout({ children }: { children: ReactNode }) {
  return (
    <RequirePermission permission={Permission.MANAGER_LOG_SOURCE} fallback={<ForbiddenState />}>
      {children}
    </RequirePermission>
  );
}
