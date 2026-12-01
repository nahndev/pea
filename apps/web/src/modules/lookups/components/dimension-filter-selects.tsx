'use client';

import type { DimensionType } from '@tomato/constants';
import type { DimensionValue } from '@tomato/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { dimensionFilter, groupDimensions, shortDimensionValue } from '@/shared/lib/dimensions';
import { useLookupDisplay } from '../hooks/use-lookup-text';
import { DIMENSION_TYPE_ALL_LABEL, DIMENSION_TYPE_LABEL } from '../lookups.constants';

const ALL = 'all';

interface DimensionFilterSelectsProps {
  /** Dimension values found in the list, counts summed */
  options: DimensionValue[];
  /** `<type>:<value>` filters, one per type */
  selected: string[];
  onChange: (selected: string[]) => void;
}

/** One select per dimension type found, e.g. `All tenants` / `Acme (120)` */
export function DimensionFilterSelects({ options, selected, onChange }: DimensionFilterSelectsProps) {
  const displayOf = useLookupDisplay();
  const selectedOf = (type: DimensionType) => selected.find((filter) => filter.startsWith(`${type}:`));
  const change = (type: DimensionType, value: string) =>
    onChange([...selected.filter((filter) => !filter.startsWith(`${type}:`)), ...(value === ALL ? [] : [value])]);

  return groupDimensions(options).map(([type, values]) => (
    <Select key={type} value={selectedOf(type) ?? ALL} onValueChange={(value) => change(type, value)}>
      <SelectTrigger aria-label={`Filter by ${DIMENSION_TYPE_LABEL[type].toLowerCase()}`} className="w-52">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-w-md">
        <SelectItem value={ALL}>{DIMENSION_TYPE_ALL_LABEL[type]}</SelectItem>
        {values.map((dimension) => {
          const display = displayOf(dimension);
          return (
            <SelectItem key={dimension.value} value={dimensionFilter(dimension)} title={dimension.value}>
              <span className={display ? 'truncate' : 'truncate font-mono text-xs'}>{display ?? shortDimensionValue(dimension.value)}</span>
              <span className="text-xs tabular-nums text-muted-foreground">({dimension.count})</span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  ));
}
