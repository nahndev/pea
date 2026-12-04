'use client';

import { Button, Checkbox, Skeleton } from '@tomato/ui';
import { useEffect, useRef } from 'react';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PaginationBar } from '@/shared/components/pagination-bar';
import { SortSelect } from '@/shared/components/sort-select';
import { buildHref } from '@/shared/lib/pagination';
import { SortTable } from '@/shared/lib/sort.constants';
import { useIssueSelection } from '../hooks/use-issue-selection';
import { useIssues } from '../hooks/use-issues';
import { groupIssuesBySubject } from '../issue-groups';
import { ISSUE_SORT_FIELD_LABEL } from '../issues.constants';
import type { IssueListParams } from '../issues.schemas';
import { IssueCard } from './issue-card';
import { IssueExportDialog } from './issue-export-dialog';
import { IssueFilters } from './issue-filters';

interface IssueListViewProps {
  analysisId: string;
  params: IssueListParams;
}

export function IssueListView({ analysisId, params }: IssueListViewProps) {
  const { data, error, isPending } = useIssues(analysisId, params);
  const pathname = `/analyses/${analysisId}/issues`;
  const hasFilters = Boolean(params.status || params.severity || params.ruleType);
  const filters = { status: params.status, severity: params.severity, ruleType: params.ruleType };
  const { ordering } = params;
  const { selected, toggle, clear, refresh } = useIssueSelection(analysisId);

  const pageItems = data?.items ?? [];
  const selectedOnPage = pageItems.filter((issue) => selected.has(issue.id)).length;
  const isPageSelected = pageItems.length > 0 && selectedOnPage === pageItems.length;

  useEffect(() => {
    if (data) refresh(data.items);
  }, [data, refresh]);

  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [params.page, params.status, params.severity, params.ruleType, ordering]);

  return (
    <div data-full-height data-wide className="grid gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="lg:min-h-0 lg:pr-2">
        <IssueFilters pathname={pathname} params={params} />
      </aside>
      <section className="flex min-w-0 flex-col gap-4 lg:min-h-0">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-2.5 shadow-card">
          <div className="flex items-center gap-3">
            <Checkbox
              aria-label="Select all issues on this page"
              checked={isPageSelected ? true : selectedOnPage > 0 ? 'indeterminate' : false}
              onCheckedChange={(checked) => toggle(pageItems, checked === true)}
              disabled={pageItems.length === 0}
            />
            <IssueExportDialog analysisId={analysisId} selected={[...selected.values()]} />
            {selected.size > 0 ? (
              <Button variant="ghost" intent="neutral" size="sm" onClick={clear}>
                Clear selection ({selected.size})
              </Button>
            ) : null}
          </div>
          <div className="flex items-center gap-4">
            {data ? (
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground tabular-nums">{data.total}</span> issues
              </p>
            ) : null}
            <SortSelect
              labels={ISSUE_SORT_FIELD_LABEL}
              cacheKey={SortTable.ISSUES}
              ordering={ordering}
              href={(next) => buildHref(pathname, { ...filters, ordering: next })}
            />
          </div>
        </div>
        <div ref={listRef} className="flex flex-col gap-4 lg:-mx-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-1 lg:pb-1">
          {isPending ? <IssueListSkeleton /> : null}
          {error ? <ErrorState error={error} /> : null}
          {data && data.items.length === 0 ? (
            <EmptyState title={hasFilters ? 'No issue matches these filters' : 'No issues found'}>
              {hasFilters ? 'Clear a filter to see more.' : 'This analysis did not raise any issue.'}
            </EmptyState>
          ) : null}
          {data && data.items.length > 0 ? (
            <>
              {groupIssuesBySubject(data.items).map((group, index) => (
                <section key={`${group.subjectId}-${index}`} className="flex flex-col gap-2">
                  {group.issues.map((issue) => (
                    <IssueCard
                      key={issue.id}
                      issue={issue}
                      href={`${pathname}/${issue.id}`}
                      isSelected={selected.has(issue.id)}
                      onSelect={(isSelected) => toggle([issue], isSelected)}
                    />
                  ))}
                </section>
              ))}
              <PaginationBar
                page={params.page}
                total={data.total}
                buildHref={(target) => buildHref(pathname, { page: target > 1 ? target : undefined, ...filters, ordering })}
              />
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function IssueListSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-36 w-full rounded-lg" />
      ))}
    </div>
  );
}
