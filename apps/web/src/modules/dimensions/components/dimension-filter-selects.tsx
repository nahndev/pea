'use client';

import type { DimensionType } from '@tomato/constants';
import type { DimensionValue } from '@tomato/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { groupDimensions, shortDimensionValue } from '@/shared/lib/dimensions';
import { DIMENSION_TYPE_ALL_LABEL, DIMENSION_TYPE_LABEL } from '../dimensions.constants';

const ALL = 'all';

interface DimensionFilterSelectsProps {
  /** Dimension values found in the list, counts summed */
  options: DimensionValue[];
  /** Filtered dimension ids */
  selected: string[];
  onChange: (selected: string[]) => void;
}

/** One select per dimension type found, e.g. `All tenants` / `Acme (120)` */
export function DimensionFilterSelects({ options, selected, onChange }: DimensionFilterSelectsProps) {
  return groupDimensions(options).map(([type, values]) => {
    const ids = values.map(({ id }) => id);
    const current = selected.find((id) => ids.includes(id));
    const change = (value: string) => onChange([...selected.filter((id) => !ids.includes(id)), ...(value === ALL ? [] : [value])]);
    return (
      <Select key={type} value={current ?? ALL} onValueChange={change}>
        <SelectTrigger aria-label={`Filter by ${DIMENSION_TYPE_LABEL[type as DimensionType].toLowerCase()}`} className="w-52">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-w-md">
          <SelectItem value={ALL}>{DIMENSION_TYPE_ALL_LABEL[type]}</SelectItem>
          {values.map(({ id, value, alias, count }) => (
            <SelectItem key={id} value={id} title={value}>
              <span className={alias ? 'truncate' : 'truncate font-mono text-xs'}>{alias ?? shortDimensionValue(value)}</span>
              <span className="text-xs tabular-nums text-muted-foreground">({count})</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  });
}
