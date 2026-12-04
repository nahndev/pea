import type { PlatformLinkView } from '@tomato/types';
import { Badge, cn } from '@tomato/ui';
import { ExternalLinkIcon, TicketIcon } from 'lucide-react';
import { PLATFORM_LABEL } from '../platforms.constants';

interface PlatformLinksProps {
  links: PlatformLinkView[];
  className?: string;
}

/** Tickets created on third-party platforms, as badges opened in a new tab */
export function PlatformLinks({ links, className }: PlatformLinksProps) {
  if (links.length === 0) return null;
  return (
    <span className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {links.map(({ platformType, key, url }) => (
        <Badge key={platformType} variant="outlined" intent="accent" asChild>
          <a href={url} target="_blank" rel="noreferrer" title={`Open ${key} in ${PLATFORM_LABEL[platformType]}`} className="gap-1 hover:underline focus-ring">
            <TicketIcon aria-hidden className="size-3" />
            {PLATFORM_LABEL[platformType]}
            <span className="font-mono">{key}</span>
            <ExternalLinkIcon aria-hidden className="size-3" />
          </a>
        </Badge>
      ))}
    </span>
  );
}
