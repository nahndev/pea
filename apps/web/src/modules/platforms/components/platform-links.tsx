import type { PlatformLinkView } from '@tomato/types';
import { cn } from '@tomato/ui';
import { ExternalLinkIcon } from 'lucide-react';
import { PLATFORM_LABEL } from '../platforms.constants';

interface PlatformLinksProps {
  links: PlatformLinkView[];
  className?: string;
}

/** Tickets created on third-party platforms, opened in a new tab */
export function PlatformLinks({ links, className }: PlatformLinksProps) {
  if (links.length === 0) return null;
  return (
    <span className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      {links.map(({ platformType, key, url }) => (
        <a
          key={platformType}
          href={url}
          target="_blank"
          rel="noreferrer"
          title={`Open ${key} in ${PLATFORM_LABEL[platformType]}`}
          className="inline-flex items-center gap-1 font-mono text-xs hover:underline focus-ring rounded-sm"
        >
          {key}
          <ExternalLinkIcon aria-hidden className="size-3" />
        </a>
      ))}
    </span>
  );
}
