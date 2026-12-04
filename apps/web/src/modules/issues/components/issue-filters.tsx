import { IssueSubjectStatus, RuleType, Severity } from '@tomato/constants';
import { Button, cn } from '@tomato/ui';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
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
    <nav aria-label="Issue filters" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Filters</h2>
        {hasFilters ? (
          <Button asChild variant="outlined" intent="danger" size="xs">
            <Link href={buildHref(pathname, { ordering: params.ordering })}>Clear all filters</Link>
          </Button>
        ) : null}
      </div>
      <FilterSection title="Status">
        {Object.values(IssueSubjectStatus).map((status) => (
          <FilterOption key={status} href={hrefWith('status', status)} isActive={params.status === status} style={ISSUE_SUBJECT_STATUS_STYLE[status]} />
        ))}
      </FilterSection>
      <FilterSection title="Severity">
        {Object.values(Severity).map((severity) => (
          <FilterOption key={severity} href={hrefWith('severity', severity)} isActive={params.severity === severity} style={SEVERITY_STYLE[severity]} />
        ))}
      </FilterSection>
      <FilterSection title="Rule">
        {Object.values(RuleType).map((ruleType) => (
          <FilterOption key={ruleType} href={hrefWith('ruleType', ruleType)} isActive={params.ruleType === ruleType} label={RULE_TYPE_LABEL[ruleType]} />
        ))}
      </FilterSection>
    </nav>
  );
}

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="group border-t pt-3">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm font-medium focus-ring [&::-webkit-details-marker]:hidden">
        <ChevronDownIcon aria-hidden className="size-4 -rotate-90 text-muted-foreground transition-transform group-open:rotate-0" />
        {title}
      </summary>
      <ul className="mt-2 flex flex-col gap-0.5">{children}</ul>
    </details>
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
