'use client';

import { IssueSubjectStatus } from '@tomato/constants';
import type { IssueSubjectView } from '@tomato/types';
import { cn, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { getApiError } from '@/shared/lib/api-client';
import { getErrorMessage } from '@/shared/lib/error-messages';
import { useUpdateIssueSubject } from '../hooks/use-issues';
import { ISSUE_SUBJECT_STATUS_STYLE } from '../issues.constants';

interface IssueSubjectStatusSelectProps {
  issueSubject: IssueSubjectView;
  size?: 'sm' | 'default';
  /** No border nor shadow, for card footers */
  isBorderless?: boolean;
}

function getStatusClassName(status: IssueSubjectStatus) {
  switch (status) {
    case IssueSubjectStatus.TO_REVIEW:
      return 'text-warning';
    case IssueSubjectStatus.PLANNING:
      return 'text-info';
    case IssueSubjectStatus.IN_PROGRESS:
      return 'text-primary';
    case IssueSubjectStatus.FIXED:
      return 'text-success';
  }
}

export function IssueSubjectStatusSelect({ issueSubject, size, isBorderless = false }: IssueSubjectStatusSelectProps) {
  const { mutate, isPending, error } = useUpdateIssueSubject(issueSubject.id);

  return (
    <div className="flex flex-col gap-1">
      <Select value={issueSubject.status} onValueChange={(status) => mutate(status as IssueSubjectStatus)} disabled={isPending}>
        <SelectTrigger aria-label="Status" size={size} className={cn('w-36', isBorderless && '-ml-2 w-auto gap-1.5 border-transparent px-2 shadow-none hover:bg-muted')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.values(IssueSubjectStatus).map((status) => (
            <SelectItem key={status} value={status}>
              <span className={cn('font-semibold', getStatusClassName(status))}>{ISSUE_SUBJECT_STATUS_STYLE[status].label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {getErrorMessage(getApiError(error).code)}
        </span>
      ) : null}
    </div>
  );
}
