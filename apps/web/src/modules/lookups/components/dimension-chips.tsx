'use client';

import type { DimensionValue } from '@tomato/types';
import { Badge, cn } from '@tomato/ui';
import Link from 'next/link';
import { groupDimensions, shortDimensionValue } from '@/shared/lib/dimensions';
import { useLookupDisplay } from '../hooks/use-lookup-text';
import { DIMENSION_TYPE_LABEL } from '../lookups.constants';

interface DimensionChipsProps {
  dimensions: DimensionValue[];
  /** Shows the measure of each value, when it has one */
  formatMeasure?: (measure: number) => string;
  /** Link of a value, e.g. the list filtered by it */
  hrefOf?: (dimension: DimensionValue) => string;
}

/** One labelled row per dimension type: each value as its lookup display (else a short id), count and measure */
export function DimensionChips({ dimensions, formatMeasure, hrefOf }: DimensionChipsProps) {
  const displayOf = useLookupDisplay();
  if (!dimensions.length) return null;

  return (
    <dl className="grid grid-cols-[max-content_1fr] items-start gap-x-3 gap-y-2">
      {groupDimensions(dimensions).map(([type, values]) => (
        <div key={type} className="contents">
          <dt className="flex h-5 items-center gap-1 text-xs text-muted-foreground">
            {DIMENSION_TYPE_LABEL[type]}
            <span className="tabular-nums">({values.length})</span>
          </dt>
          <dd>
            <ul className="flex flex-wrap gap-1">
              {values.map((dimension) => {
                const { value, count, measure } = dimension;
                const display = displayOf(dimension);
                const content = (
                  <Badge variant="outlined" intent="neutral" className="gap-1 font-normal" title={`${display ? `${display} (${value})` : value}: ${count} log lines`}>
                    <span className={cn('max-w-40 truncate', !display && 'font-mono text-muted-foreground')}>{display ?? shortDimensionValue(value)}</span>
                    <span className="tabular-nums text-muted-foreground">×{count}</span>
                    {measure !== undefined && formatMeasure ? <span className="tabular-nums font-medium">{formatMeasure(measure)}</span> : null}
                  </Badge>
                );
                return (
                  <li key={value}>
                    {hrefOf ? (
                      <Link href={hrefOf(dimension)} className="focus-ring rounded-full">
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </li>
                );
              })}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}
