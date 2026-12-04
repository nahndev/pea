'use client';

import { IssueSubjectStatus, RuleType, Severity } from '@tomato/constants';
import { Button, cn } from '@tomato/ui';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useId, useState } from 'react';
import { StatusBadge, type StatusStyle } from '@/shared/components/status-badge';
import { buildHref } from '@/shared/lib/pagination';
import { SEVERITY_STYLE } from '@/shared/lib/severity.constants';
import { ISSUE_SUBJECT_STATUS_STYLE, RULE_TYPE_LABEL } from '../issues.constants';
import type { IssueListParams } from '../issues.schemas';

type FilterKey = 'status' | 'severity' | 'ruleType';

interface IssueFiltersProps {
  pathname: string;
  params: IssueListParams;
}

export function IssueFilters({ pathname, params }: IssueFiltersProps) {
  const hasFilters = Boolean(params.status || params.severity || params.ruleType);
  const hrefWith = (key: FilterKey, value: string | undefined) =>
    buildHref(pathname, {
      status: params.status,
      severity: params.severity,
      ruleType: params.ruleType,
      ordering: params.ordering,
      [key]: params[key] === value ? undefined : value,
    });

  return (
    <nav aria-label="Issue filters" className="flex flex-col gap-4 lg:h-full lg:min-h-0">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Filters</h2>
        {hasFilters ? (
          <Button asChild variant="outlined" intent="danger" size="xs">
            <Link href={buildHref(pathname, { ordering: params.ordering })}>Clear all filters</Link>
          </Button>
        ) : null}
      </div>
      <FilterSection title="Status" isDefaultOpen={Boolean(params.status)}>
        {Object.values(IssueSubjectStatus).map((status) => (
          <FilterOption key={status} href={hrefWith('status', status)} isActive={params.status === status} style={ISSUE_SUBJECT_STATUS_STYLE[status]} />
        ))}
      </FilterSection>
      <FilterSection title="Severity" isDefaultOpen>
        {Object.values(Severity).map((severity) => (
          <FilterOption key={severity} href={hrefWith('severity', severity)} isActive={params.severity === severity} style={SEVERITY_STYLE[severity]} />
        ))}
      </FilterSection>
      <FilterSection title="Rule" isDefaultOpen={Boolean(params.ruleType)} isScrollable>
        {Object.values(RuleType).map((ruleType) => (
          <FilterOption key={ruleType} href={hrefWith('ruleType', ruleType)} isActive={params.ruleType === ruleType} label={RULE_TYPE_LABEL[ruleType]} />
        ))}
      </FilterSection>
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

function FilterSection({ title, isDefaultOpen = false, isScrollable = false, children }: FilterSectionProps) {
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
  style?: StatusStyle;
  label?: string;
}

function FilterOption({ href, isActive, style, label }: FilterOptionProps) {
  return (
    <li>
      <Link
        href={href}
        aria-current={isActive ? 'true' : undefined}
        className={cn(
          'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-ring',
          isActive && 'bg-primary/10 font-medium text-foreground',
        )}
      >
        {style ? <StatusBadge style={style} hasDot /> : <span className="truncate">{label}</span>}
        {isActive ? <CheckIcon aria-hidden className="ml-auto size-4 shrink-0 text-primary" /> : null}
      </Link>
    </li>
  );
}
