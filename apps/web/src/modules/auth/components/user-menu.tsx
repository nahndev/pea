'use client';

import { Avatar, AvatarFallback, Button, useSidebar } from '@tomato/ui';
import { LogOutIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LOGIN_PATH } from '@/shared/lib/login';
import { ACCOUNT_PATH } from '../auth.constants';
import { useCurrentUser, useLogout } from '../hooks/use-auth';
import { userInitials } from '../user-initials';

/** The signed-in user, linking to their account, with sign out, for the sidebar footer */
export function UserMenu() {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const { mutate, isPending } = useLogout();
  const { isMobile, setOpenMobile } = useSidebar();

  if (!user) return null;

  return (
    <div className="flex items-center gap-3 rounded-md p-1 group-data-[collapsible=icon]:p-0">
      <Link
        href={ACCOUNT_PATH}
        onClick={() => isMobile && setOpenMobile(false)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md focus-ring hover:opacity-80"
        aria-label="My account"
        title="My account"
      >
        <Avatar className="size-8">
          <AvatarFallback>{userInitials(user.name)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate text-sm font-medium">{user.name}</span>
          <span className="truncate text-xs text-muted-foreground">{user.group.name}</span>
        </div>
      </Link>
      <Button
        variant="ghost"
        intent="neutral"
        size="icon-sm"
        className="group-data-[collapsible=icon]:hidden"
        onClick={() => mutate(undefined, { onSettled: () => router.replace(LOGIN_PATH) })}
        disabled={isPending}
        aria-label="Sign out"
      >
        <LogOutIcon aria-hidden />
      </Button>
    </div>
  );
}
