'use client';

import { TableRow, cn } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import type { ComponentProps, MouseEvent } from 'react';
import { ROW_LINK_IGNORE_SELECTOR, rowLinkAction } from '../lib/row-link';

interface LinkTableRowProps extends ComponentProps<typeof TableRow> {
  /** A plain row when missing */
  href?: string;
}

/** Opens `href` on a click anywhere in the row; keep a `Link` in a cell for keyboard and screen readers */
export function LinkTableRow({ href, className, ...props }: LinkTableRowProps) {
  const router = useRouter();
  if (!href) return <TableRow className={className} {...props} />;

  const handle = (event: MouseEvent<HTMLTableRowElement>) => {
    const action = rowLinkAction({
      button: event.button,
      isModified: event.ctrlKey || event.metaKey || event.shiftKey,
      isOnControl: (event.target as HTMLElement).closest(ROW_LINK_IGNORE_SELECTOR) !== null,
      hasSelection: Boolean(window.getSelection()?.toString()),
    });
    if (action === 'open') router.push(href);
    if (action === 'open-new-tab') window.open(href, '_blank', 'noopener');
  };

  return <TableRow className={cn('cursor-pointer', className)} onClick={handle} onAuxClick={handle} {...props} />;
}
