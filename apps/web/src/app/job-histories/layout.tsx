import { Permission } from '@tomato/constants';
import type { ReactNode } from 'react';
import { ForbiddenState, RequirePermission } from '@/modules/auth';

export default function JobHistoriesLayout({ children }: { children: ReactNode }) {
  return (
    <RequirePermission permission={Permission.MANAGER_JOB} fallback={<ForbiddenState />}>
      {children}
    </RequirePermission>
  );
}
