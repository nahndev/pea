'use client';

import { ORDERING_DESC_PREFIX, SortOrder } from '@tomato/constants';
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { orderOf, saveOrdering } from '../lib/sort';
import { DEFAULT_SORT, type SortTable } from '../lib/sort.constants';

interface SortSelectProps<Field extends string> {
  /** Field labels, in menu order */
  labels: Record<Field, string>;
  /** Table whose ordering cookie is saved */
  cacheKey: SortTable;
  ordering: string | undefined;
  href: (ordering: string | undefined) => string;
  /** Keeps the scroll position, e.g. when the list sits under other content */
  scroll?: boolean;
}

/** Sort field select plus an ascending / descending button, in place of sortable table headers */
export function SortSelect<Field extends string>({ labels, cacheKey, ordering, href, scroll }: SortSelectProps<Field>) {
  const router = useRouter();
  const fields = Object.keys(labels) as Field[];
  const field = fields.find((value) => orderOf(ordering, value));
  const isDesc = field ? orderOf(ordering, field) === SortOrder.DESC : false;

  const apply = (next: string | undefined) => {
    saveOrdering(cacheKey, next);
    router.push(href(next), { scroll });
  };
  const toOrdering = (value: string, desc: boolean) => (desc ? `${ORDERING_DESC_PREFIX}${value}` : value);

  return (
    <div className="flex items-center gap-1">
      <Select value={field ?? DEFAULT_SORT} onValueChange={(value) => apply(value === DEFAULT_SORT ? undefined : toOrdering(value, isDesc))}>
        <SelectTrigger aria-label="Sort by" size="sm" className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={DEFAULT_SORT}>Default order</SelectItem>
          {fields.map((value) => (
            <SelectItem key={value} value={value}>
              {labels[value]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {field ? (
        <Button
          variant="ghost"
          intent="neutral"
          size="icon-sm"
          aria-label={isDesc ? 'Sort ascending' : 'Sort descending'}
          title={isDesc ? 'Descending' : 'Ascending'}
          onClick={() => apply(toOrdering(field, !isDesc))}
        >
          {isDesc ? <ArrowDownIcon aria-hidden /> : <ArrowUpIcon aria-hidden />}
        </Button>
      ) : null}
    </div>
  );
}
