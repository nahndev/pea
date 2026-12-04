'use client';

import { IssueSortField, ORDERING_DESC_PREFIX, SortOrder } from '@tomato/constants';
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { orderOf, saveOrdering } from '@/shared/lib/sort';
import { SortTable } from '@/shared/lib/sort.constants';
import { DEFAULT_SORT, ISSUE_SORT_FIELD_LABEL } from '../issues.constants';

interface IssueSortProps {
  ordering: string | undefined;
  href: (ordering: string | undefined) => string;
}

export function IssueSort({ ordering, href }: IssueSortProps) {
  const router = useRouter();
  const field = Object.values(IssueSortField).find((value) => orderOf(ordering, value));
  const isDesc = field ? orderOf(ordering, field) === SortOrder.DESC : false;

  const apply = (next: string | undefined) => {
    saveOrdering(SortTable.ISSUES, next);
    router.push(href(next));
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
          {Object.values(IssueSortField).map((value) => (
            <SelectItem key={value} value={value}>
              {ISSUE_SORT_FIELD_LABEL[value]}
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
