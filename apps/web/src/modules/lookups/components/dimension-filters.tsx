'use client';

import { Badge } from '@tomato/ui';
import { XIcon } from 'lucide-react';
import Link from 'next/link';
import { LookupText } from './lookup-text';

interface DimensionFiltersProps {
  /** `<type>:<value>` of each filtered dimension value */
  filters: string[];
  /** Link of the list without `filter` */
  hrefWithout: (filter: string) => string;
}

/** Active dimension filters, each removable */
export function DimensionFilters({ filters, hrefWithout }: DimensionFiltersProps) {
  if (!filters.length) return null;

  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Dimension filters">
      {filters.map((filter) => (
        <li key={filter}>
          <Badge variant="soft" intent="info" className="gap-1">
            <LookupText text={`[dimension:${filter}]`} />
            <Link href={hrefWithout(filter)} scroll={false} aria-label={`Remove the filter ${filter}`} className="focus-ring rounded-sm">
              <XIcon className="size-3" aria-hidden />
            </Link>
          </Badge>
        </li>
      ))}
    </ul>
  );
}
