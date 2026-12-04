'use client';

import { Button, cn } from '@tomato/ui';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useId, useState } from 'react';
import { StatusBadge, type StatusStyle } from './status-badge';

interface FilterSidebarProps {
  label: string;
  /** Link that clears every filter; none when no filter is set */
  clearHref?: string;
  scroll?: boolean;
  children: ReactNode;
}

/** Filters of a list, one collapsible section each, for a left sidebar */
export function FilterSidebar({ label, clearHref, scroll, children }: FilterSidebarProps) {
  return (
    <nav aria-label={label} className="flex flex-col gap-4 lg:h-full lg:min-h-0">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Filters</h2>
        {clearHref ? (
          <Button asChild variant="outlined" intent="danger" size="xs">
            <Link href={clearHref} scroll={scroll}>
              Clear all filters
            </Link>
          </Button>
        ) : null}
      </div>
      {children}
    </nav>
  );
}

interface FilterSectionProps {
  title: string;
  isDefaultOpen?: boolean;
  /** Shrinks to the height left in the sidebar and scrolls its options, under a title that stays in place */
  isScrollable?: boolean;
  children: ReactNode;
}

export function FilterSection({ title, isDefaultOpen = false, isScrollable = false, children }: FilterSectionProps) {
  const [isOpen, setIsOpen] = useState(isDefaultOpen);
  const listId = useId();

  return (
    <section className={cn('flex flex-col border-t pt-3', isScrollable ? 'min-h-0' : 'shrink-0')}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((value) => !value)}
        className="flex shrink-0 items-center gap-1.5 rounded-sm text-left text-sm font-medium focus-ring"
      >
        <ChevronDownIcon aria-hidden className={cn('size-4 text-muted-foreground transition-transform', !isOpen && '-rotate-90')} />
        {title}
      </button>
      {isOpen ? (
        <ul id={listId} className={cn('mt-2 flex flex-col gap-0.5', isScrollable && 'min-h-0 overflow-y-auto')}>
          {children}
        </ul>
      ) : null}
    </section>
  );
}

interface FilterOptionProps {
  href: string;
  isActive: boolean;
  /** Shown as a status badge; otherwise `children` are shown */
  style?: StatusStyle;
  title?: string;
  scroll?: boolean;
  children?: ReactNode;
}

/** A link that sets the filter, or clears it when it is the active value */
export function FilterOption({ href, isActive, style, title, scroll, children }: FilterOptionProps) {
  return (
    <li>
      <Link
        href={href}
        scroll={scroll}
        title={title}
        aria-current={isActive ? 'true' : undefined}
        className={cn(
          'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-ring',
          isActive && 'bg-primary/10 font-medium text-foreground',
        )}
      >
        {style ? <StatusBadge style={style} hasDot /> : <span className="min-w-0 truncate">{children}</span>}
        {isActive ? <CheckIcon aria-hidden className="ml-auto size-4 shrink-0 text-primary" /> : null}
      </Link>
    </li>
  );
}
