'use client';

import type { DimensionValue } from '@tomato/types';
import { Badge } from '@tomato/ui';
import Link from 'next/link';
import { dimensionToken } from '@/shared/lib/dimensions';
import { DIMENSION_TYPE_LABEL } from '../lookups.constants';
import { LookupText } from './lookup-text';

interface DimensionChipsProps {
  dimensions: DimensionValue[];
  /** Shows the measure of each value, when it has one */
  formatMeasure?: (measure: number) => string;
  /** Link of a value, e.g. the list filtered by it */
  hrefOf?: (dimension: DimensionValue) => string;
  /** Tooltip of a value; its type, id and count by default */
  titleOf?: (dimension: DimensionValue) => string;
  /** Values shown, the others are counted */
  limit?: number;
}

/** Dimension values with their lookup display, count and measure */
export function DimensionChips({ dimensions, formatMeasure, hrefOf, titleOf, limit = dimensions.length }: DimensionChipsProps) {
  if (!dimensions.length) return null;
  const hidden = dimensions.length - limit;

  return (
    <ul className="flex flex-wrap items-center gap-1">
      {dimensions.slice(0, limit).map((dimension) => {
        const { type, value, count, measure } = dimension;
        const content = (
          <Badge variant="outlined" intent="neutral" className="gap-1 font-normal" title={titleOf?.(dimension) ?? `${DIMENSION_TYPE_LABEL[type]} ${value}: ${count} log lines`}>
            <span className="max-w-40 truncate">
              <LookupText text={dimensionToken(dimension)} />
            </span>
            <span className="tabular-nums text-muted-foreground">×{count}</span>
            {measure !== undefined && formatMeasure ? <span className="tabular-nums">{formatMeasure(measure)}</span> : null}
          </Badge>
        );
        return (
          <li key={`${type}:${value}`}>
            {hrefOf ? (
              <Link href={hrefOf(dimension)} className="focus-ring rounded-sm" scroll={false}>
                {content}
              </Link>
            ) : (
              content
            )}
          </li>
        );
      })}
      {hidden > 0 ? <li className="text-xs text-muted-foreground">+{hidden}</li> : null}
    </ul>
  );
}
