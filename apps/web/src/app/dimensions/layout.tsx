import { Permission } from '@tomato/constants';
import type { ReactNode } from 'react';
import { ForbiddenState, RequirePermission } from '@/modules/auth';

export default function DimensionsLayout({ children }: { children: ReactNode }) {
  return (
    <RequirePermission permission={Permission.MANAGER_DIMENSION} fallback={<ForbiddenState />}>
      {children}
    </RequirePermission>
  );
}
