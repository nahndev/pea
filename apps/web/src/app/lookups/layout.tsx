import { Permission } from '@tomato/constants';
import type { ReactNode } from 'react';
import { ForbiddenState, RequirePermission } from '@/modules/auth';

export default function LookupsLayout({ children }: { children: ReactNode }) {
  return (
    <RequirePermission permission={Permission.MANAGER_LOOKUP} fallback={<ForbiddenState />}>
      {children}
    </RequirePermission>
  );
}
