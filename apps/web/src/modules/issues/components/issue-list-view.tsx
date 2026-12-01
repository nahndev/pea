'use client';

import { IssueSortField } from '@tomato/constants';
import type { IssueView } from '@tomato/types';
import { Button, Checkbox, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@tomato/ui';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { LinkTableRow } from '@/shared/components/link-table-row';
import { PaginationBar } from '@/shared/components/pagination-bar';
import { SortableTableHead } from '@/shared/components/sortable-table-head';
import { StatusBadge } from '@/shared/components/status-badge';
import { TableSkeleton } from '@/shared/components/table-skeleton';
import { formatDateTime } from '@/shared/lib/format';
import { buildHref } from '@/shared/lib/pagination';
import { SEVERITY_STYLE } from '@/shared/lib/severity.constants';
import { SortTable } from '@/shared/lib/sort.constants';
import { useIssues } from '../hooks/use-issues';
import { ISSUE_SUBJECT_STATUS_STYLE, RULE_TYPE_LABEL } from '../issues.constants';
import type { IssueListParams } from '../issues.schemas';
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
  const sortHref = (next: string | undefined) => buildHref(pathname, { ...filters, ordering: next });
  const [selected, setSelected] = useState<ReadonlyMap<string, IssueView>>(new Map());

  const pageItems = data?.items ?? [];
  const selectedOnPage = pageItems.filter((issue) => selected.has(issue.id)).length;
  const isPageSelected = pageItems.length > 0 && selectedOnPage === pageItems.length;

  const toggle = (issues: IssueView[], isChecked: boolean) =>
    setSelected((current) => {
      const next = new Map(current);
      for (const issue of issues) {
        if (isChecked) next.set(issue.id, issue);
        else next.delete(issue.id);
      }
      return next;
    });

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <IssueFilters analysisId={analysisId} params={params} />
        <div className="flex items-center gap-2">
          {selected.size > 0 ? (
            <Button variant="ghost" intent="neutral" size="sm" onClick={() => setSelected(new Map())}>
              Clear selection ({selected.size})
            </Button>
          ) : null}
          <IssueExportDialog
            analysisId={analysisId}
            params={params}
            selected={[...selected.values()]}
            pageItems={pageItems}
            total={data?.total ?? 0}
          />
        </div>
      </div>
      {isPending ? <TableSkeleton /> : null}
      {error ? <ErrorState error={error} /> : null}
      {data && data.items.length === 0 ? (
        <EmptyState title={hasFilters ? 'No issue matches these filters' : 'No issues found'}>
          {hasFilters ? 'Clear a filter to see more.' : 'This analysis did not raise any issue.'}
        </EmptyState>
      ) : null}
      {data && data.items.length > 0 ? (
        <>
          <div className="rounded-lg border bg-card shadow-card">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="Select all issues on this page"
                      checked={isPageSelected ? true : selectedOnPage > 0 ? 'indeterminate' : false}
                      onCheckedChange={(checked) => toggle(pageItems, checked === true)}
                    />
                  </TableHead>
                  <SortableTableHead field={IssueSortField.SEVERITY} cacheKey={SortTable.ISSUES} ordering={ordering} href={sortHref} className="w-28">
                    Severity
                  </SortableTableHead>
                  <SortableTableHead field={IssueSortField.RULE} cacheKey={SortTable.ISSUES} ordering={ordering} href={sortHref} className="w-1/3">
                    Rule
                  </SortableTableHead>
                  <SortableTableHead field={IssueSortField.DESCRIPTION} cacheKey={SortTable.ISSUES} ordering={ordering} href={sortHref}>
                    Details
                  </SortableTableHead>
                  <SortableTableHead field={IssueSortField.STATUS} cacheKey={SortTable.ISSUES} ordering={ordering} href={sortHref} className="w-32">
                    Status
                  </SortableTableHead>
                  <SortableTableHead field={IssueSortField.ISSUE_COUNT} cacheKey={SortTable.ISSUES} ordering={ordering} href={sortHref} className="w-20 text-right">
                    Count
                  </SortableTableHead>
                  <SortableTableHead field={IssueSortField.CREATED_AT} cacheKey={SortTable.ISSUES} ordering={ordering} href={sortHref} className="w-44">
                    Raised
                  </SortableTableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((issue) => (
                  <LinkTableRow key={issue.id} href={`${pathname}/${issue.id}`} data-state={selected.has(issue.id) ? 'selected' : undefined}>
                    <TableCell data-row-link-ignore>
                      <Checkbox
                        aria-label={`Select issue ${RULE_TYPE_LABEL[issue.rule.type]}`}
                        checked={selected.has(issue.id)}
                        onCheckedChange={(checked) => toggle([issue], checked === true)}
                      />
                    </TableCell>
                    <TableCell>
                      <StatusBadge style={SEVERITY_STYLE[issue.severity]} />
                    </TableCell>
                    <TableCell>
                      <p className="truncate font-medium" title={RULE_TYPE_LABEL[issue.rule.type]}>
                        {RULE_TYPE_LABEL[issue.rule.type]}
                      </p>
                      <p className="truncate font-mono text-xs text-muted-foreground" title={issue.subject.description}>
                        {issue.subject.description}
                      </p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <Link
                        href={`${pathname}/${issue.id}`}
                        title={issue.description ?? issue.rule.description}
                        className="block truncate hover:underline focus-ring rounded-sm"
                      >
                        {issue.description ?? issue.rule.description}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <StatusBadge style={ISSUE_SUBJECT_STATUS_STYLE[issue.issueSubject.status]} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{issue.issueCount}</TableCell>
                    <TableCell className="truncate text-muted-foreground">{formatDateTime(issue.createdAt)}</TableCell>
                  </LinkTableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginationBar
            page={params.page}
            total={data.total}
            buildHref={(target) => buildHref(pathname, { page: target > 1 ? target : undefined, ...filters, ordering })}
          />
        </>
      ) : null}
    </section>
  );
}
