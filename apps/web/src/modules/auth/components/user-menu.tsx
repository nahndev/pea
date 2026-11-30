'use client';

import { Avatar, AvatarFallback, Button } from '@tomato/ui';
import { LogOutIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { LOGIN_PATH } from '@/shared/lib/login';
import { useCurrentUser, useLogout } from '../hooks/use-auth';
import { userInitials } from '../user-initials';

/** The signed-in user with sign out, for the sidebar footer */
export function UserMenu() {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const { mutate, isPending } = useLogout();

  if (!user) return null;

  return (
    <div className="flex items-center gap-3 rounded-md p-1 group-data-[collapsible=icon]:p-0">
      <Avatar className="size-8">
        <AvatarFallback>{userInitials(user.name)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col leading-tight group-data-[collapsible=icon]:hidden">
        <span className="truncate text-sm font-medium">{user.name}</span>
        <span className="truncate text-xs text-muted-foreground">{user.group.name}</span>
      </div>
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
