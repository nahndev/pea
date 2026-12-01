import { Permission } from '@tomato/constants';
import type { ReactNode } from 'react';
import { ForbiddenState, RequirePermission } from '@/modules/auth';

export default function IdentitiesLayout({ children }: { children: ReactNode }) {
  return (
    <RequirePermission permission={Permission.MANAGER_IDENTITY} fallback={<ForbiddenState />}>
      {children}
    </RequirePermission>
  );
}
