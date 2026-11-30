'use client';

import { Skeleton } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ForbiddenState, hasPermission, useCurrentUser } from '@/modules/auth';
import { NAV_ITEMS } from '../lib/navigation.constants';

/** Opens the first menu page the user may see */
export function HomeRedirect() {
  const router = useRouter();
  const { data: user, isPending } = useCurrentUser();
  const target = NAV_ITEMS.find(({ permission }) => hasPermission(user, permission));

  useEffect(() => {
    if (target) router.replace(target.href);
  }, [router, target]);

  if (isPending || target) return <Skeleton className="h-40 w-full" />;
  return <ForbiddenState />;
}
