'use client';

import type { IssueView } from '@tomato/types';
import { Checkbox, cn } from '@tomato/ui';
import { LayersIcon } from 'lucide-react';
import Link from 'next/link';
import { PlatformLinks } from '@/modules/platforms';
import { RichText } from '@/shared/components/rich-text';
import { StatusBadge } from '@/shared/components/status-badge';
import { SubjectContent } from '@/shared/components/subject-content';
import { formatDateTime, formatNumber, formatRelativeTime } from '@/shared/lib/format';
import { SEVERITY_STYLE } from '@/shared/lib/severity.constants';
import { RULE_TYPE_LABEL } from '../issues.constants';
import { IssueSubjectStatusSelect } from './issue-subject-status-select';

interface IssueCardProps {
  issue: IssueView;
  href: string;
  isSelected: boolean;
  onSelect: (isSelected: boolean) => void;
}

export function IssueCard({ issue, href, isSelected, onSelect }: IssueCardProps) {
  const ruleLabel = RULE_TYPE_LABEL[issue.rule.type];
  const details = issue.description ?? issue.rule.description;

  return (
    <article
      className={cn(
        'flex gap-3 rounded-lg border bg-card p-4 shadow-card transition-colors hover:border-primary/40',
        isSelected && 'border-primary bg-primary/5',
      )}
    >
      <Checkbox aria-label={`Select issue ${ruleLabel}`} checked={isSelected} onCheckedChange={(checked) => onSelect(checked === true)} className="mt-1" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <Link href={href} className="mb-1 rounded-sm text-sm font-medium text-foreground underline-offset-4 hover:underline focus-ring">
          <RichText text={details} />
        </Link>
        <SubjectContent subject={issue.subject} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <StatusBadge style={SEVERITY_STYLE[issue.severity]} hasDot />
          <IssueSubjectStatusSelect issueSubject={issue.issueSubject} size="sm" />
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <LayersIcon aria-hidden className="size-3.5" />
            {formatNumber(issue.issueCount)} {issue.issueCount === 1 ? 'occurrence' : 'occurrences'}
          </span>
          <time dateTime={issue.createdAt} title={formatDateTime(issue.createdAt)}>
            Last seen {formatRelativeTime(issue.createdAt)}
          </time>
          <PlatformLinks links={issue.issueSubject.links} />
        </div>
      </div>
    </article>
  );
}
